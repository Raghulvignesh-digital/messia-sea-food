-- Store customer GPS coordinates captured during checkout.

alter table public.orders
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_accuracy_m double precision;

alter table public.orders
  drop constraint if exists orders_latitude_range,
  drop constraint if exists orders_longitude_range,
  drop constraint if exists orders_location_accuracy_range;

alter table public.orders
  add constraint orders_latitude_range check (latitude is null or (latitude >= -90 and latitude <= 90)),
  add constraint orders_longitude_range check (longitude is null or (longitude >= -180 and longitude <= 180)),
  add constraint orders_location_accuracy_range check (location_accuracy_m is null or location_accuracy_m >= 0);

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
  v_latitude double precision;
  v_longitude double precision;
  v_location_accuracy double precision;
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

  v_latitude := nullif(p->>'latitude', '')::double precision;
  v_longitude := nullif(p->>'longitude', '')::double precision;
  v_location_accuracy := nullif(p->>'location_accuracy_m', '')::double precision;
  if (v_latitude is null) <> (v_longitude is null) then
    raise exception 'GPS location is incomplete';
  end if;
  if v_latitude is not null and (v_latitude < -90 or v_latitude > 90 or v_longitude < -180 or v_longitude > 180) then
    raise exception 'Invalid GPS location';
  end if;

  select coalesce((select value::numeric from public.shop_config where key = 'free_delivery_above'), 999)
    into v_free_above;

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
    landmark, instructions, latitude, longitude, location_accuracy_m,
    subtotal, delivery_charge, total, payment_method, payment_status, status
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
    v_latitude,
    v_longitude,
    v_location_accuracy,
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

revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;
