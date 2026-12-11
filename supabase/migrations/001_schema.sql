-- Messia Sea Food: schema, security and admin helpers. Run once in Supabase > SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tamil_name text,
  category_id uuid not null references public.categories(id) on delete restrict,
  price_per_kg numeric(10,2) not null check (price_per_kg >= 0),
  stock_kg numeric(10,3) not null default 0 check (stock_kg >= 0),
  low_stock_kg numeric(10,3) not null default 2 check (low_stock_kg >= 0),
  is_available boolean not null default true,
  is_active boolean not null default true,
  description text not null default '',
  cleaning_options text[] not null default array['whole','cleaned']
    check (cleaning_options <@ array['whole','cleaned','sliced','custom']),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);
create index products_active_idx on public.products(is_active);
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  path text not null,
  alt text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images(product_id);

create table public.delivery_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  pincode text,
  delivery_charge numeric(10,2) not null default 0 check (delivery_charge >= 0),
  min_order numeric(10,2) not null default 0 check (min_order >= 0),
  delivery_window text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  business_name text not null default 'Messia Sea Food',
  whatsapp_number text,
  phone text,
  address text,
  upi_id text,
  upi_qr_path text,
  default_delivery_charge numeric(10,2) not null default 0,
  min_order_amount numeric(10,2) not null default 0,
  free_delivery_threshold numeric(10,2),
  business_hours text,
  order_closing_time time,
  store_open boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1) on conflict do nothing;
create trigger store_settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  mobile text not null,
  alt_mobile text,
  address text not null,
  area_id uuid references public.delivery_areas(id),
  area_name text,
  landmark text,
  pincode text,
  instructions text,
  subtotal numeric(10,2) not null check (subtotal >= 0),
  delivery_charge numeric(10,2) not null default 0 check (delivery_charge >= 0),
  total numeric(10,2) not null check (total >= 0),
  payment_method text not null check (payment_method in ('cod','upi')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','pending_verification','paid','failed')),
  status text not null default 'pending'
    check (status in ('pending','confirmed','preparing','ready_for_dispatch','out_for_delivery','delivered','cancelled')),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_mobile_idx on public.orders(mobile);
create index orders_status_idx on public.orders(status);
create index orders_created_idx on public.orders(created_at desc);
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  qty_kg numeric(10,3) not null check (qty_kg > 0),
  cleaning text not null,
  line_total numeric(10,2) not null check (line_total >= 0)
);
create index order_items_order_idx on public.order_items(order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method text not null check (method in ('cod','upi')),
  amount numeric(10,2) not null check (amount >= 0),
  upi_reference text,
  status text not null default 'pending_verification'
    check (status in ('pending_verification','verified','rejected')),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments(order_id);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  change_kg numeric(10,3) not null,
  new_stock_kg numeric(10,3) not null,
  reason text,
  order_id uuid references public.orders(id) on delete set null,
  created_by uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);
create index stock_movements_product_idx on public.stock_movements(product_id, created_at desc);

-- Admin-only stock change that also writes the history row, in one transaction.
create or replace function public.admin_adjust_stock(p_product uuid, p_new_stock numeric, p_reason text)
returns numeric language plpgsql security definer set search_path = public as $$
declare old_stock numeric;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if p_new_stock < 0 then raise exception 'Stock cannot be negative'; end if;
  select stock_kg into old_stock from public.products where id = p_product for update;
  if not found then raise exception 'Product not found'; end if;
  update public.products set stock_kg = p_new_stock where id = p_product;
  insert into public.stock_movements (product_id, change_kg, new_stock_kg, reason)
    values (p_product, p_new_stock - old_stock, p_new_stock, p_reason);
  return p_new_stock;
end; $$;

-- ===== Row Level Security =====
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.delivery_areas enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.stock_movements enable row level security;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid());
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid());

create policy "admin sees own row" on public.admin_users for select to authenticated using (user_id = auth.uid());

create policy "public reads active categories" on public.categories for select to anon, authenticated using (is_active);
create policy "admin manages categories" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public reads active products" on public.products for select to anon, authenticated using (is_active);
create policy "admin manages products" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public reads images of active products" on public.product_images for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.is_active));
create policy "admin manages images" on public.product_images for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public reads active areas" on public.delivery_areas for select to anon, authenticated using (is_active);
create policy "admin manages areas" on public.delivery_areas for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public reads settings" on public.store_settings for select to anon, authenticated using (true);
create policy "admin manages settings" on public.store_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Orders, items, payments and stock history: admin only. Customers will place orders
-- through a secure server-side function in Phase 3, never by writing to these tables.
create policy "admin manages orders" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin manages order items" on public.order_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin manages payments" on public.payments for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin reads stock history" on public.stock_movements for select to authenticated using (public.is_admin());

-- ===== Product photo storage =====
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
  on conflict (id) do nothing;
create policy "public views product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "admin uploads product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
create policy "admin updates product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
create policy "admin deletes product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());
