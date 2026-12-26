-- Tabel dan aturan akses Ngopskuy. Semua uang rupiah bulat, hari memakai WIB.

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  role text not null check (role in ('kasir', 'admin'))
);

create table public.settings (
  id boolean primary key default true check (id),
  store_name text not null check (btrim(store_name) <> ''),
  address text not null default '',
  tax_percent numeric(5, 2) not null check (tax_percent between 0 and 100)
);

create table public.categories (
  id text primary key,
  name text not null check (btrim(name) <> ''),
  sort_order integer not null,
  is_active boolean not null default true
);
create unique index categories_name_key on public.categories (lower(btrim(name)));

create table public.products (
  id text primary key,
  category_id text not null references public.categories (id),
  name text not null check (btrim(name) <> ''),
  price integer not null check (price >= 0),
  photo_url text,
  is_active boolean not null default true,
  is_sold_out boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index products_name_key on public.products (lower(btrim(name)));
create index products_category_id_idx on public.products (category_id);

create table public.modifier_groups (
  id text primary key,
  name text not null check (btrim(name) <> ''),
  is_required boolean not null,
  max_select integer not null check (max_select >= 1),
  created_at timestamptz not null default now()
);

create table public.modifiers (
  id text primary key,
  group_id text not null references public.modifier_groups (id) on delete cascade,
  name text not null check (btrim(name) <> ''),
  price_delta integer not null default 0 check (price_delta >= 0),
  is_default boolean not null default false,
  sort_order integer not null
);
create index modifiers_group_id_idx on public.modifiers (group_id);

create table public.product_modifier_groups (
  product_id text not null references public.products (id) on delete cascade,
  group_id text not null references public.modifier_groups (id) on delete cascade,
  sort_order integer not null,
  primary key (product_id, group_id)
);
create index product_modifier_groups_group_id_idx
  on public.product_modifier_groups (group_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  idempotency_key text not null unique check (idempotency_key <> ''),
  -- Nomor mulai lagi dari 1 setiap hari WIB.
  order_date date not null,
  number integer not null check (number >= 1),
  type text not null check (type in ('takeaway', 'dine_in')),
  table_number text,
  customer_name text,
  status text not null default 'baru'
    check (status in ('baru', 'diproses', 'selesai')),
  status_changed_at timestamptz not null default now(),
  subtotal bigint not null check (subtotal >= 0),
  discount_type text check (discount_type in ('percent', 'amount')),
  discount_value numeric,
  discount_amount bigint not null default 0
    check (discount_amount between 0 and subtotal),
  tax_percent numeric(5, 2) not null,
  tax_amount bigint not null check (tax_amount >= 0),
  total bigint not null,
  cashier_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (order_date, number),
  check (total = subtotal - discount_amount + tax_amount),
  check ((discount_type is null) = (discount_value is null)),
  check ((type = 'dine_in') = (table_number is not null))
);
create index orders_created_at_idx on public.orders (created_at);
create index orders_open_idx on public.orders (status) where status <> 'selesai';
create index orders_cashier_id_idx on public.orders (cashier_id);

-- Nama dan harga disalin, jadi perubahan menu tidak mengubah transaksi lama.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  position integer not null,
  name text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 99),
  note text not null default '',
  unique (order_id, position)
);

create table public.order_item_modifiers (
  order_item_id uuid not null references public.order_items (id) on delete cascade,
  position integer not null,
  name text not null,
  price_delta integer not null,
  primary key (order_item_id, position)
);

create table public.payments (
  order_id uuid primary key references public.orders (id) on delete cascade,
  method text not null check (method in ('tunai', 'qris')),
  received bigint not null,
  change bigint not null check (change >= 0),
  paid_at timestamptz not null default now()
);

-- Null jika akun tidak punya profil, jadi akun yang mendaftar sendiri
-- tidak mendapat akses apa pun.
create function private.user_role() returns text
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = (select auth.uid()) $$;

create function private.wib_date(at timestamptz) returns date
language sql immutable set search_path = ''
as $$ select (at at time zone 'Asia/Jakarta')::date $$;

-- Kasir hanya hari ini, ditambah pesanan yang masih tampil di Antrean.
create function private.can_see_order(
  created_at timestamptz, status text, status_changed_at timestamptz
) returns boolean
language sql stable set search_path = ''
as $$
  select case private.user_role()
    when 'admin' then true
    when 'kasir' then
      status <> 'selesai'
      or private.wib_date(created_at) = private.wib_date(now())
      or private.wib_date(status_changed_at) = private.wib_date(now())
    else false
  end
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- Tabel pesanan sengaja hanya bisa dibaca. Perubahan lewat fungsi database.
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant update on public.settings to authenticated;
grant insert, update, delete on
  public.categories, public.products, public.modifier_groups,
  public.modifiers, public.product_modifier_groups
to authenticated;

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.modifier_groups enable row level security;
alter table public.modifiers enable row level security;
alter table public.product_modifier_groups enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_item_modifiers enable row level security;
alter table public.payments enable row level security;

create policy "Lihat profil sendiri" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

create policy "Pegawai membaca" on public.settings
  for select to authenticated using ((select private.user_role()) is not null);
create policy "Admin mengubah" on public.settings
  for update to authenticated
  using ((select private.user_role()) = 'admin')
  with check ((select private.user_role()) = 'admin');

do $$
declare t text;
begin
  foreach t in array array['categories', 'products', 'modifier_groups',
    'modifiers', 'product_modifier_groups'] loop
    execute format('create policy "Pegawai membaca" on public.%I for select
      to authenticated using ((select private.user_role()) is not null)', t);
    execute format('create policy "Admin menambah" on public.%I for insert
      to authenticated with check ((select private.user_role()) = ''admin'')', t);
    execute format('create policy "Admin mengubah" on public.%I for update
      to authenticated using ((select private.user_role()) = ''admin'')
      with check ((select private.user_role()) = ''admin'')', t);
    execute format('create policy "Admin menghapus" on public.%I for delete
      to authenticated using ((select private.user_role()) = ''admin'')', t);
  end loop;
end $$;

create policy "Pegawai membaca" on public.orders for select to authenticated
  using (private.can_see_order(created_at, status, status_changed_at));
-- Subkueri ke orders ikut disaring oleh aturan di atas.
create policy "Ikut pesanannya" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "Ikut pesanannya" on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "Ikut itemnya" on public.order_item_modifiers
  for select to authenticated
  using (exists (select 1 from public.order_items i where i.id = order_item_id));
