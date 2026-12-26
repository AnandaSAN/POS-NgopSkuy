-- Mengembalikan data demo: menu awal, pengaturan, dan transaksi 14 hari.

-- Selama data demo diisi, sinyal ditahan lalu dikirim sekali di akhir.
create or replace function private.announce_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if current_setting('ngopskuy.silent', true) = 'on' then
    return null;
  end if;
  perform realtime.send('{}'::jsonb, 'changed', 'pos', true);
  return null;
end $$;

create function private.seed_menu() returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.settings (store_name, address, tax_percent)
  values ('Ngopskuy', 'Jl. Contoh No. 1, Jakarta', 10);

  insert into public.categories (id, name, sort_order) values
    ('kopi', 'Kopi', 1), ('kopi-susu', 'Kopi susu', 2),
    ('non-kopi', 'Non-kopi', 3), ('teh', 'Teh', 4), ('makanan', 'Makanan', 5);

  -- created_at dibuat berurutan supaya urutan tampilnya tetap.
  insert into public.modifier_groups (id, name, is_required, max_select, created_at)
  select id, name, is_required, max_select, now() + n * interval '1 millisecond'
  from (values
    (1, 'suhu', 'Suhu', true, 1), (2, 'ukuran', 'Ukuran', true, 1),
    (3, 'gula', 'Gula', true, 1), (4, 'biji', 'Biji kopi', true, 1),
    (5, 'tambahan-kopi', 'Tambahan', false, 3), (6, 'topping', 'Topping', false, 2),
    (7, 'penyajian', 'Penyajian', true, 1), (8, 'saus', 'Saus', false, 2)
  ) v (n, id, name, is_required, max_select);

  insert into public.modifiers (id, group_id, sort_order, name, price_delta, is_default)
  select group_id || '-' || sort_order, group_id, sort_order, name, price_delta,
    sort_order = 1 and group_id not in ('tambahan-kopi', 'topping', 'saus')
  from (values
    ('suhu', 1, 'Dingin', 0), ('suhu', 2, 'Panas', 0),
    ('ukuran', 1, 'Reguler', 0), ('ukuran', 2, 'Besar', 5000),
    ('gula', 1, 'Gula normal', 0), ('gula', 2, 'Gula sedikit', 0),
    ('gula', 3, 'Tanpa gula', 0),
    ('biji', 1, 'Gayo', 0), ('biji', 2, 'Toraja', 3000), ('biji', 3, 'Kintamani', 4000),
    ('tambahan-kopi', 1, 'Extra shot', 6000), ('tambahan-kopi', 2, 'Susu oat', 8000),
    ('tambahan-kopi', 3, 'Sirup vanila', 5000), ('tambahan-kopi', 4, 'Sirup karamel', 5000),
    ('topping', 1, 'Boba', 5000), ('topping', 2, 'Cincau', 4000),
    ('topping', 3, 'Krim keju', 7000),
    ('penyajian', 1, 'Dihangatkan', 0), ('penyajian', 2, 'Biasa', 0),
    ('saus', 1, 'Sambal', 0), ('saus', 2, 'Mayones', 0), ('saus', 3, 'Keju leleh', 5000)
  ) v (group_id, sort_order, name, price_delta);

  insert into public.products
    (id, category_id, name, price, photo_url, is_sold_out, created_at)
  select id, category_id, name, price, '/menu/' || id || '.webp',
    id in ('cold-brew', 'pisang'), now() + n * interval '1 millisecond'
  from (values
    (1, 'espresso', 'kopi', 'Espresso', 15000),
    (2, 'americano', 'kopi', 'Americano', 20000),
    (3, 'tubruk', 'kopi', 'Kopi tubruk', 14000),
    (4, 'v60', 'kopi', 'V60', 25000),
    (5, 'cold-brew', 'kopi', 'Cold brew', 26000),
    (6, 'gula-aren', 'kopi-susu', 'Kopi susu gula aren', 22000),
    (7, 'latte', 'kopi-susu', 'Cafe latte', 26000),
    (8, 'cappuccino', 'kopi-susu', 'Cappuccino', 26000),
    (9, 'mocha', 'kopi-susu', 'Mocha', 29000),
    (10, 'karamel', 'kopi-susu', 'Caramel macchiato', 31000),
    (11, 'cokelat', 'non-kopi', 'Cokelat', 24000),
    (12, 'matcha', 'non-kopi', 'Matcha latte', 27000),
    (13, 'red-velvet', 'non-kopi', 'Red velvet', 25000),
    (14, 'teh-tarik', 'teh', 'Teh tarik', 18000),
    (15, 'teh-leci', 'teh', 'Es teh leci', 20000),
    (16, 'teh-melati', 'teh', 'Teh melati', 12000),
    (17, 'croissant', 'makanan', 'Croissant mentega', 22000),
    (18, 'roti-bakar', 'makanan', 'Roti bakar cokelat keju', 20000),
    (19, 'kentang', 'makanan', 'Kentang goreng', 18000),
    (20, 'pisang', 'makanan', 'Pisang goreng', 16000)
  ) v (n, id, category_id, name, price);

  insert into public.product_modifier_groups (product_id, group_id, sort_order)
  select p.id, g.group_id, g.n
  from public.products p
  cross join lateral unnest(string_to_array(case
    when p.category_id = 'kopi-susu' then 'suhu,ukuran,gula,tambahan-kopi'
    when p.id = 'americano' then 'suhu,ukuran,tambahan-kopi'
    when p.id = 'tubruk' then 'biji,gula'
    when p.id = 'v60' then 'biji,suhu'
    when p.id = 'cold-brew' then 'ukuran'
    when p.id in ('cokelat', 'matcha') then 'suhu,ukuran,gula,topping'
    when p.id = 'red-velvet' then 'suhu,ukuran,topping'
    when p.id = 'teh-tarik' then 'suhu,gula,topping'
    when p.id = 'teh-leci' then 'ukuran,gula'
    when p.id = 'teh-melati' then 'suhu,gula'
    when p.id = 'croissant' then 'penyajian'
    when p.id = 'kentang' then 'saus'
  end, ',')) with ordinality g (group_id, n);
end $$;

-- Transaksi acak 14 hari terakhir, ditambah tiga pesanan yang masih berjalan.
create function private.seed_orders(p_cashier uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  v_today date := private.wib_date(now());
  v_tax_percent numeric := (select tax_percent from public.settings);
  v_order record;
  v_product record;
  v_modifiers jsonb;
  v_lines jsonb;
  v_line jsonb;
  v_quantity integer;
  v_subtotal bigint;
  v_cut bigint;
  v_tax bigint;
  v_total bigint;
  v_received bigint;
  v_is_cash boolean;
  v_is_dine_in boolean;
  v_position integer;
  v_order_id uuid;
  v_item_id uuid;
begin
  for v_order in
    select * from (
      -- Jam buka 08.00-21.00 WIB
      select private.wib_start(v_today - day)
          + (480 + floor(random() * 780)) * interval '1 minute' as at,
        'selesai' as status
      from generate_series(0, 13) day,
        lateral generate_series(1, 8 + (day * 5) % 8) n
    ) past where at <= now() - interval '15 minutes'
    union all
    select now() - age, status from (values
      (interval '9 minutes', 'diproses'), (interval '5 minutes', 'baru'),
      (interval '2 minutes', 'baru')) v (age, status)
    order by at
  loop
    v_lines := '[]';
    v_subtotal := 0;
    for i in 1 .. 1 + floor(random() * 3)::integer loop
      select id, name, price into v_product from public.products
      where is_active and not is_sold_out order by random() limit 1;
      -- Satu pilihan acak per grup, grup opsional tidak selalu diisi.
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', name, 'priceDelta', price_delta) order by position), '[]')
      into v_modifiers
      from (
        select distinct on (l.group_id)
          m.name, m.price_delta, l.sort_order as position
        from public.product_modifier_groups l
        join public.modifier_groups g on g.id = l.group_id
        join public.modifiers m on m.group_id = g.id
        where l.product_id = v_product.id
          and (g.is_required or random() < 0.15)
        order by l.group_id, random()
      ) picked;
      v_quantity := case when random() < 0.25 then 2 else 1 end;
      v_subtotal := v_subtotal + v_quantity * (v_product.price + (
        select coalesce(sum((value ->> 'priceDelta')::integer), 0)
        from jsonb_array_elements(v_modifiers)));
      v_lines := v_lines || jsonb_build_object('name', v_product.name,
        'price', v_product.price, 'quantity', v_quantity,
        'note', case when random() < 0.12 then 'Jangan terlalu manis' else '' end,
        'modifiers', v_modifiers);
    end loop;

    v_cut := case when random() < 0.12 then round(v_subtotal * 0.1) else 0 end;
    v_tax := round((v_subtotal - v_cut) * v_tax_percent / 100);
    v_total := v_subtotal - v_cut + v_tax;
    v_is_dine_in := random() < 0.4;
    v_is_cash := random() < 0.6;
    v_received := case when v_is_cash and random() < 0.6
      then ceil(v_total / 10000.0) * 10000 else v_total end;

    insert into public.orders (idempotency_key, order_date, number, type,
      table_number, customer_name, status, status_changed_at, subtotal,
      discount_type, discount_value, discount_amount, tax_percent, tax_amount,
      total, cashier_id, created_at)
    values ('demo-' || gen_random_uuid(), private.wib_date(v_order.at),
      (select coalesce(max(number), 0) + 1 from public.orders
        where order_date = private.wib_date(v_order.at)),
      case when v_is_dine_in then 'dine_in' else 'takeaway' end,
      case when v_is_dine_in then (1 + floor(random() * 12))::text end,
      case when not v_is_dine_in then
        (array['Budi', 'Sari', 'Dewi', 'Rizky', 'Putri', 'Agus'])
          [1 + floor(random() * 9)::integer] end,
      v_order.status,
      case when v_order.status = 'baru' then v_order.at
        else v_order.at + (3 + floor(random() * 6)) * interval '1 minute' end,
      v_subtotal, case when v_cut > 0 then 'percent' end,
      case when v_cut > 0 then 10 end, v_cut, v_tax_percent, v_tax, v_total,
      p_cashier, v_order.at)
    returning id into v_order_id;

    for v_line, v_position in
      select value, ordinality from jsonb_array_elements(v_lines) with ordinality
    loop
      insert into public.order_items
        (order_id, position, name, unit_price, quantity, note)
      values (v_order_id, v_position, v_line ->> 'name',
        (v_line ->> 'price')::integer, (v_line ->> 'quantity')::integer,
        v_line ->> 'note')
      returning id into v_item_id;
      insert into public.order_item_modifiers
        (order_item_id, position, name, price_delta)
      select v_item_id, ordinality, value ->> 'name',
        (value ->> 'priceDelta')::integer
      from jsonb_array_elements(v_line -> 'modifiers') with ordinality;
    end loop;

    insert into public.payments (order_id, method, received, change, paid_at)
    values (v_order_id, case when v_is_cash then 'tunai' else 'qris' end,
      v_received, v_received - v_total, v_order.at);
  end loop;
end $$;

-- Menghapus semua menu dan transaksi. Akun login tidak disentuh.
create function private.reset_demo() returns void
language plpgsql set search_path = ''
as $$
declare v_cashier uuid;
begin
  -- Kunci yang sama dengan create_order, supaya tidak ada pesanan di tengah.
  perform pg_advisory_xact_lock(hashtext('ngopskuy.create_order'));
  perform set_config('ngopskuy.silent', 'on', true);
  -- "where true" karena API Supabase menolak delete tanpa where.
  delete from public.orders where true;
  delete from public.products where true;
  delete from public.modifier_groups where true;
  delete from public.categories where true;
  delete from public.settings where true;
  perform private.seed_menu();
  select id into v_cashier from public.profiles
  order by role = 'kasir' desc, id limit 1;
  -- Tanpa akun, transaksi contoh dilewati karena wajib punya kasir.
  if found then
    perform private.seed_orders(v_cashier);
  end if;
  perform set_config('ngopskuy.silent', 'off', true);
  perform realtime.send('{}'::jsonb, 'changed', 'pos', true);
end $$;

create function public.reset_demo_data() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_role(true);
  perform private.reset_demo();
end $$;

revoke all on function private.seed_menu(), private.seed_orders(uuid),
  private.reset_demo() from public;
revoke all on function public.reset_demo_data() from public, anon;
grant execute on function public.reset_demo_data() to authenticated;
