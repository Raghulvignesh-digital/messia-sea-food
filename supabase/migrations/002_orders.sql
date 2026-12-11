-- Messia Sea Food: Phase 3 database (checkout, orders, stock hold, UPI settings)
-- Run once in Supabase: SQL Editor > New query > paste all > Run.
-- If Supabase asks about RLS, choose "Run and enable RLS".
-- Run once. If Supabase reports an error, stop and review the SQL result before running it again.

-- 1. Shop settings (UPI ID, WhatsApp number, free delivery threshold)
create table if not exists public.shop_config (
  key text primary key,
  value text not null
);

alter table public.shop_config enable row level security;

drop policy if exists "shop_config public read" on public.shop_config;
create policy "shop_config public read" on public.shop_config
  for select using (true);

drop policy if exists "shop_config admin write" on public.shop_config;
create policy "shop_config admin write" on public.shop_config
  for all using (public.is_admin()) with check (public.is_admin());

grant select on public.shop_config to anon, authenticated;
grant insert, update, delete on public.shop_config to authenticated;

insert into public.shop_config (key, value) values
  ('upi_id', 'messiaseafoods.68320544@hdfcbank'),
  ('whatsapp_number', '917904589245'),
  ('free_delivery_above', '999')
on conflict (key) do nothing;

-- 2. Delivery areas: every locality supplied by the shop owner
insert into public.delivery_areas (name, delivery_charge, min_order, delivery_window, is_active)
select v.name, 10, 150, '7 to 10 am', true
from (values
  -- Kasimedu (original rate)
  ('Kasimedu'),
  -- Central Chennai
  ('Anna Nagar'), ('Arumbakkam'), ('Aminjikarai'), ('Ayanavaram'),
  ('Chetpet'), ('Chintadripet'), ('Choolai'), ('Choolaimedu'), ('Egmore'),
  ('George Town'), ('Gopalapuram'), ('Kilpauk'), ('Kodambakkam'), ('Koyambedu'),
  ('Mylapore'), ('Nandanam'), ('Nungambakkam'), ('Park Town'), ('Parry''s Corner'),
  ('Pudupet'), ('Purasaiwalkam'), ('Royapettah'), ('Saidapet'), ('Shenoy Nagar'),
  ('T. Nagar'), ('Teynampet'), ('Triplicane (Tiruvallikeni)'), ('Vadapalani'), ('West Mambalam'),
  -- South Chennai (including OMR, ECR and GST stretches)
  ('Adambakkam'), ('Adyar'), ('Alandur'), ('Besant Nagar'), ('Chromepet'),
  ('Ekkaduthangal'), ('Guindy'), ('Guduvancheri'), ('Injambakkam'), ('Karapakkam'),
  ('K.K. Nagar'), ('Kottivakkam'), ('Kotturpuram'), ('Madipakkam'), ('Mandaveli'),
  ('Medavakkam'), ('Meenambakkam'), ('Neelankarai'), ('Palavakkam'), ('Pallavaram'),
  ('Pallikaranai'), ('Perumbakkam'), ('Perungalathur'), ('Perungudi'), ('Puzhuthivakkam'),
  ('Selaiyur'), ('Sholinganallur'), ('St. Thomas Mount'), ('Tambaram'), ('Tharamani'),
  ('Thiruvanmiyur'), ('Thoraipakkam'), ('Tirusulam'), ('Vandalur'), ('Velachery'),
  -- North Chennai
  ('Basin Bridge'), ('Ennore'), ('Eranavur'), ('Kodungaiyur'), ('Kolathur'),
  ('Madhavaram'), ('Manali'), ('MKB Nagar'), ('Moolakadai'), ('Perambur'),
  ('Peravallur'), ('Pulianthope'), ('Puzhal'), ('Red Hills'), ('Royapuram'),
  ('Tondiarpet'), ('Thiruvottiyur'), ('Vyasarpadi'), ('Washermanpet'),
  -- West Chennai
  ('Alapakkam'), ('Alwarthirunagar'), ('Ambattur'), ('Avadi'), ('Iyyapanthangal'),
  ('Jafferkhanpet'), ('Kattupakkam'), ('Korattur'), ('Kovur'), ('Kundrathur'),
  ('Maduravoyal'), ('Mangadu'), ('Manapakkam'), ('Mogappair'), ('Mugalivakkam'),
  ('Nesapakkam'), ('Nolambur'), ('Padi'), ('Pattabiram'), ('Poonamallee'),
  ('Porur'), ('Ramavaram'), ('Saligramam'), ('Tiruverkadu'), ('Valasaravakkam'),
  ('Vanagaram'), ('Virugambakkam')
) as v(name)
where not exists (select 1 from public.delivery_areas d where d.name = v.name);

-- 3. Order numbers
create sequence if not exists public.order_number_seq;

-- 4. Place an order. Prices, delivery charge and stock are all checked here,
--    never trusted from the browser. Stock is held when the order is placed.
create or replace function public.create_order(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_area public.delivery_areas%rowtype;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty numeric;
  v_cleaning text;
  v_subtotal numeric := 0;
  v_delivery numeric;
  v_total numeric;
  v_order_id uuid;
  v_order_number text;
  v_method text := coalesce(p->>'payment_method', 'cod');
  v_mobile text := regexp_replace(coalesce(p->>'mobile', ''), '\D', '', 'g');
  v_free_above numeric;
  v_new_stock numeric;
  v_line numeric;
begin
  if v_method not in ('cod', 'upi') then
    raise exception 'Choose a payment method';
  end if;
  if length(v_mobile) < 10 then
    raise exception 'Enter a valid 10-digit mobile number';
  end if;
  if coalesce(trim(p->>'customer_name'), '') = '' then
    raise exception 'Enter your name';
  end if;
  if coalesce(trim(p->>'address'), '') = '' then
    raise exception 'Enter your delivery address';
  end if;
  if jsonb_typeof(p->'items') <> 'array' or jsonb_array_length(p->'items') = 0 then
    raise exception 'Your cart is empty';
  end if;
  if (select count(distinct x->>'slug') from jsonb_array_elements(p->'items') x)
     <> jsonb_array_length(p->'items') then
    raise exception 'Each product can appear only once in the cart';
  end if;

  select * into v_area from public.delivery_areas
    where id = (p->>'area_id')::uuid and is_active;
  if not found then
    raise exception 'Please choose a delivery area';
  end if;

  select coalesce((select value::numeric from public.shop_config where key = 'free_delivery_above'), 999)
    into v_free_above;

  -- Pass 1: lock each product, check it, and total the price from the database
  for v_item in select * from jsonb_array_elements(p->'items') loop
    v_qty := (v_item->>'qty_kg')::numeric;
    v_cleaning := coalesce(v_item->>'cleaning', 'whole');

    if v_qty is null or v_qty <= 0 or v_qty > 50 or (v_qty * 2) <> floor(v_qty * 2) then
      raise exception 'Quantity must be in 0.5 kg steps, up to 50 kg';
    end if;

    select * into v_product from public.products
      where slug = v_item->>'slug' and is_active
      for update;
    if not found then
      raise exception 'A product in your cart is no longer available';
    end if;
    if not v_product.is_available then
      raise exception '% is not available today', v_product.name;
    end if;
    if v_product.stock_kg < v_qty then
      raise exception 'Only % kg of % is left', v_product.stock_kg, v_product.name;
    end if;
    if not (v_cleaning = any (v_product.cleaning_options)) then
      raise exception 'That preparation is not offered for %', v_product.name;
    end if;

    v_subtotal := v_subtotal + round(v_product.price_per_kg * v_qty, 2);
  end loop;

  if v_subtotal < v_area.min_order then
    raise exception 'Minimum order for % is Rs. %', v_area.name, v_area.min_order;
  end if;

  v_delivery := case when v_subtotal >= v_free_above then 0 else v_area.delivery_charge end;
  v_total := v_subtotal + v_delivery;

  v_order_number := 'MSF' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD')
                    || '-' || lpad(nextval('public.order_number_seq')::text, 4, '0');

  insert into public.orders (
    order_number, customer_name, mobile, alt_mobile, address, area_id, area_name,
    landmark, instructions, subtotal, delivery_charge, total,
    payment_method, payment_status, status
  ) values (
    v_order_number,
    trim(p->>'customer_name'),
    v_mobile,
    nullif(regexp_replace(coalesce(p->>'alt_mobile', ''), '\D', '', 'g'), ''),
    trim(p->>'address'),
    v_area.id,
    v_area.name,
    nullif(trim(coalesce(p->>'landmark', '')), ''),
    nullif(trim(coalesce(p->>'instructions', '')), ''),
    v_subtotal,
    v_delivery,
    v_total,
    v_method,
    case when v_method = 'upi' then 'pending_verification' else 'unpaid' end,
    'pending'
  ) returning id into v_order_id;

  insert into public.payments (order_id, method, amount, upi_reference, status)
  values (
    v_order_id,
    v_method,
    v_total,
    case when v_method = 'upi' then nullif(trim(coalesce(p->>'upi_reference', '')), '') end,
    'pending_verification'
  );

  -- Pass 2: write the lines and hold the stock
  for v_item in select * from jsonb_array_elements(p->'items') loop
    v_qty := (v_item->>'qty_kg')::numeric;
    v_cleaning := coalesce(v_item->>'cleaning', 'whole');

    select * into v_product from public.products where slug = v_item->>'slug';
    v_line := round(v_product.price_per_kg * v_qty, 2);

    insert into public.order_items (
      order_id, product_id, product_name, unit_price, qty_kg, cleaning, line_total
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.price_per_kg, v_qty, v_cleaning, v_line
    );

    update public.products
      set stock_kg = stock_kg - v_qty
      where id = v_product.id
      returning stock_kg into v_new_stock;

    insert into public.stock_movements (product_id, change_kg, new_stock_kg, reason, order_id)
    values (v_product.id, -v_qty, v_new_stock, 'order_placed', v_order_id);
  end loop;

  return jsonb_build_object(
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'delivery_charge', v_delivery,
    'total', v_total,
    'payment_method', v_method,
    'upi_id', (select value from public.shop_config where key = 'upi_id'),
    'whatsapp_number', (select value from public.shop_config where key = 'whatsapp_number')
  );
end;
$$;

-- 5. Track an order: needs the order number AND the mobile number used to order
create or replace function public.track_order(p_order_number text, p_mobile text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'order_number', o.order_number,
    'status', o.status,
    'payment_status', o.payment_status,
    'payment_method', o.payment_method,
    'total', o.total,
    'created_at', o.created_at
  )
  from public.orders o
  where o.order_number = upper(trim(p_order_number))
    and o.mobile = regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g');
$$;

-- 6. Admin cancels an order and the held stock goes back
create or replace function public.admin_cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
  v_new_stock numeric;
begin
  if not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  perform 1 from public.orders
    where id = p_order_id and status not in ('cancelled', 'delivered')
    for update;
  if not found then
    raise exception 'This order cannot be cancelled';
  end if;

  for r in select product_id, qty_kg from public.order_items where order_id = p_order_id loop
    update public.products
      set stock_kg = stock_kg + r.qty_kg
      where id = r.product_id
      returning stock_kg into v_new_stock;

    insert into public.stock_movements (product_id, change_kg, new_stock_kg, reason, order_id, created_by)
    values (r.product_id, r.qty_kg, v_new_stock, 'order_cancelled', p_order_id, auth.uid());
  end loop;

  update public.orders set status = 'cancelled', updated_at = now() where id = p_order_id;
  update public.payments set status = 'cancelled' where order_id = p_order_id;
end;
$$;

-- 7. Permissions: customers can only call these functions, never read or write the order tables directly
revoke all on function public.create_order(jsonb) from public;
revoke all on function public.track_order(text, text) from public;
revoke all on function public.admin_cancel_order(uuid) from public;

grant execute on function public.create_order(jsonb) to anon, authenticated;
grant execute on function public.track_order(text, text) to anon, authenticated;
grant execute on function public.admin_cancel_order(uuid) to authenticated;
