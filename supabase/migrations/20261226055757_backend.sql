-- Fungsi baca dan simpan untuk halaman, sinyal realtime, dan foto menu.
-- Semua fungsi baca mengembalikan bentuk yang sama dengan src/types.

create function private.require_role(p_admin_only boolean) returns text
language plpgsql stable set search_path = ''
as $$
declare v_role text := private.user_role();
begin
  if v_role is null then
    raise exception 'Sesi berakhir. Masuk lagi.';
  end if;
  if p_admin_only and v_role <> 'admin' then
    raise exception 'Hanya admin yang bisa membuka atau mengubah ini.';
  end if;
  return v_role;
end $$;

create function private.wib_start(p_day date) returns timestamptz
language sql immutable set search_path = ''
as $$ select p_day::timestamp at time zone 'Asia/Jakarta' $$;

revoke all on function private.require_role(boolean),
  private.wib_start(date) from public;
grant execute on function private.require_role(boolean),
  private.wib_start(date) to authenticated;

create function public.get_catalog() returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'categories', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'sortOrder', sort_order, 'isActive', is_active)
        order by sort_order, id), '[]')
      from public.categories),
    'products', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', p.id, 'categoryId', p.category_id, 'name', p.name,
        'price', p.price, 'photoUrl', p.photo_url, 'isActive', p.is_active,
        'isSoldOut', p.is_sold_out,
        'modifierGroupIds', (
          select coalesce(jsonb_agg(l.group_id order by l.sort_order), '[]')
          from public.product_modifier_groups l where l.product_id = p.id))
        order by p.created_at, p.id), '[]')
      from public.products p),
    'modifierGroups', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', g.id, 'name', g.name, 'isRequired', g.is_required,
        'maxSelect', g.max_select,
        'modifiers', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', m.id, 'name', m.name, 'priceDelta', m.price_delta,
            'isDefault', m.is_default, 'sortOrder', m.sort_order)
            order by m.sort_order), '[]')
          from public.modifiers m where m.group_id = g.id))
        order by g.created_at, g.id), '[]')
      from public.modifier_groups g))
$$;

-- Fungsi baca pesanan memeriksa peran sekali di awal, bukan per baris.
create function public.get_queue() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_role(false);
  return jsonb_build_object(
    'baru', (
      select coalesce(jsonb_agg(private.order_json(id) order by created_at), '[]')
      from public.orders where status = 'baru'),
    'diproses', (
      select coalesce(jsonb_agg(private.order_json(id) order by created_at), '[]')
      from public.orders where status = 'diproses'),
    'selesai', (
      select coalesce(
        jsonb_agg(private.order_json(id) order by status_changed_at desc), '[]')
      from public.orders where status = 'selesai'
        and status_changed_at >= private.wib_start(private.wib_date(now()))));
end $$;

create function public.get_orders(p_from date, p_to date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if private.require_role(false) <> 'admin' then
    p_from := private.wib_date(now());
    p_to := p_from;
  end if;
  return (
    select coalesce(jsonb_agg(private.order_json(id) order by created_at desc), '[]')
    from public.orders
    where created_at >= private.wib_start(p_from)
      and created_at < private.wib_start(p_to + 1));
end $$;

-- Omzet = subtotal - diskon. Periode tanpa transaksi dilengkapi di aplikasi.
create function public.get_sales_summary(p_from date, p_to date, p_unit text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_days integer := p_to - p_from + 1;
  v_start timestamptz := private.wib_start(p_from);
  v_end timestamptz := private.wib_start(p_to + 1);
  v_previous timestamptz := private.wib_start(p_from - v_days);
  v_format text := case p_unit when 'hour' then 'YYYY-MM-DD"T"HH24'
    when 'day' then 'YYYY-MM-DD' else 'YYYY-MM' end;
begin
  perform private.require_role(true);
  return (
    with sold as materialized (
      select o.id, o.subtotal - o.discount_amount as net, p.method,
        to_char(o.created_at at time zone 'Asia/Jakarta', v_format) as key
      from public.orders o join public.payments p on p.order_id = o.id
      where o.created_at >= v_start and o.created_at < v_end
    )
    select jsonb_build_object(
      'revenue', (select coalesce(sum(net), 0) from sold),
      'count', (select count(*) from sold),
      -- Null jika toko belum punya data sejauh itu.
      'previous', case when exists (
        select 1 from public.orders
        where created_at < v_previous + interval '1 day'
      ) then (
        select jsonb_build_object(
          'revenue', coalesce(sum(subtotal - discount_amount), 0),
          'count', count(*))
        from public.orders
        where created_at >= v_previous and created_at < v_start
          and created_at <= now() - v_days * interval '1 day'
      ) end,
      'periods', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'key', key, 'revenue', revenue, 'count', count) order by key), '[]')
        from (select key, sum(net) as revenue, count(*) as count
          from sold group by key) k),
      'topProducts', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'name', name, 'quantity', quantity) order by quantity desc, name), '[]')
        from (select i.name, sum(i.quantity) as quantity
          from sold join public.order_items i on i.order_id = sold.id
          group by i.name order by 2 desc, 1 limit 10) t),
      'payments', (
        select jsonb_agg(jsonb_build_object('method', m.method,
          'revenue', (select coalesce(sum(net), 0) from sold
            where sold.method = m.method),
          'count', (select count(*) from sold where sold.method = m.method))
          order by m.position)
        from (values (1, 'tunai'), (2, 'qris')) m (position, method))));
end $$;

-- Fungsi simpan menu berjalan dengan hak pemanggil, jadi RLS tetap berlaku.
create function public.save_category(p_input jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.require_role(true);
  insert into public.categories (id, name, is_active, sort_order)
  values (p_input ->> 'id', btrim(p_input ->> 'name'),
    (p_input ->> 'isActive')::boolean,
    (select coalesce(max(sort_order), 0) + 1 from public.categories))
  on conflict (id) do update
  set name = excluded.name, is_active = excluded.is_active;
end $$;

create function public.move_category(p_id text, p_step integer) returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.require_role(true);
  -- Digeser 1,5 posisi supaya melewati tepat satu tetangga.
  with ranked as (
    select id, row_number() over (order by sort_order, id) as position
    from public.categories
  ), moved as (
    select id, row_number() over (order by
      position + case when id = p_id then sign(p_step) * 1.5 else 0 end) as position
    from ranked
  )
  update public.categories c set sort_order = m.position
  from moved m where m.id = c.id and c.sort_order <> m.position;
end $$;

-- Mengembalikan foto lama jika diganti, supaya filenya bisa dihapus.
create function public.save_product(p_input jsonb) returns text
language plpgsql set search_path = ''
as $$
declare
  v_id text := p_input ->> 'id';
  v_photo text := p_input ->> 'photoUrl';
  v_old_photo text;
begin
  perform private.require_role(true);
  select photo_url into v_old_photo from public.products where id = v_id;
  insert into public.products (id, category_id, name, price, photo_url, is_active)
  values (v_id, p_input ->> 'categoryId', btrim(p_input ->> 'name'),
    (p_input ->> 'price')::integer, v_photo, (p_input ->> 'isActive')::boolean)
  on conflict (id) do update
  set category_id = excluded.category_id, name = excluded.name,
    price = excluded.price, photo_url = excluded.photo_url,
    is_active = excluded.is_active;

  delete from public.product_modifier_groups where product_id = v_id;
  -- Grup yang baru saja dihapus admin lain dilewati.
  insert into public.product_modifier_groups (product_id, group_id, sort_order)
  select v_id, g.id, w.position
  from jsonb_array_elements_text(p_input -> 'modifierGroupIds')
    with ordinality w (id, position)
  join public.modifier_groups g on g.id = w.id;

  return case when v_old_photo is distinct from v_photo then v_old_photo end;
end $$;

create function public.save_modifier_group(p_input jsonb) returns void
language plpgsql set search_path = ''
as $$
declare v_id text := p_input ->> 'id';
begin
  perform private.require_role(true);
  insert into public.modifier_groups (id, name, is_required, max_select)
  values (v_id, btrim(p_input ->> 'name'), (p_input ->> 'isRequired')::boolean,
    (p_input ->> 'maxSelect')::integer)
  on conflict (id) do update
  set name = excluded.name, is_required = excluded.is_required,
    max_select = excluded.max_select;

  delete from public.modifiers where group_id = v_id and id not in (
    select value ->> 'id' from jsonb_array_elements(p_input -> 'modifiers'));
  insert into public.modifiers
    (id, group_id, name, price_delta, is_default, sort_order)
  select value ->> 'id', v_id, btrim(value ->> 'name'),
    (value ->> 'priceDelta')::integer, (value ->> 'isDefault')::boolean, ordinality
  from jsonb_array_elements(p_input -> 'modifiers') with ordinality
  on conflict (id) do update
  set name = excluded.name, price_delta = excluded.price_delta,
    is_default = excluded.is_default, sort_order = excluded.sort_order;
end $$;

create function public.delete_modifier_group(p_id text) returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.require_role(true);
  delete from public.modifier_groups where id = p_id;
end $$;

create function public.save_settings(p_input jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.require_role(true);
  update public.settings set store_name = btrim(p_input ->> 'storeName'),
    address = btrim(p_input ->> 'address'),
    tax_percent = (p_input ->> 'taxPercent')::numeric
  where id;
end $$;

do $$
declare f regprocedure;
begin
  foreach f in array array[
    'public.get_catalog()', 'public.get_queue()',
    'public.get_orders(date, date)', 'public.get_sales_summary(date, date, text)',
    'public.save_category(jsonb)', 'public.move_category(text, integer)',
    'public.save_product(jsonb)', 'public.save_modifier_group(jsonb)',
    'public.delete_modifier_group(text)', 'public.save_settings(jsonb)'
  ]::regprocedure[] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Sinyal realtime hanya berarti "ada yang berubah", tanpa isi data.
-- Setiap perangkat lalu memuat ulang lewat fungsi baca di atas.
create function private.announce_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform realtime.send('{}'::jsonb, 'changed', 'pos', true);
  return null;
end $$;
revoke all on function private.announce_change() from public;

do $$
declare t text;
begin
  foreach t in array array['orders', 'settings', 'categories', 'products',
    'modifier_groups', 'modifiers', 'product_modifier_groups'] loop
    execute format('create trigger announce_change
      after insert or update or delete on public.%I
      for each statement execute function private.announce_change()', t);
  end loop;
end $$;

create policy "Pegawai mendengar perubahan" on realtime.messages
  for select to authenticated
  using ((select realtime.topic()) = 'pos'
    and (select private.user_role()) is not null);

-- Foto dibaca lewat alamat publik, jadi hanya admin yang butuh aturan.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu', 'menu', true, 1048576, array['image/jpeg']);

create policy "Admin melihat foto menu" on storage.objects
  for select to authenticated
  using (bucket_id = 'menu' and (select private.user_role()) = 'admin');
create policy "Admin mengunggah foto menu" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'menu' and (select private.user_role()) = 'admin');
create policy "Admin menghapus foto menu" on storage.objects
  for delete to authenticated
  using (bucket_id = 'menu' and (select private.user_role()) = 'admin');
