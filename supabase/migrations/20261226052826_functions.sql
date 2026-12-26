-- Kesalahan berkode P0001 pesannya boleh ditampilkan apa adanya ke kasir.

create function private.order_json(p_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', o.id,
    'idempotencyKey', o.idempotency_key,
    'number', lpad(o.number::text, greatest(3, length(o.number::text)), '0'),
    'type', o.type,
    'tableNumber', o.table_number,
    'customerName', o.customer_name,
    'status', o.status,
    'statusChangedAt', o.status_changed_at,
    'items', (
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'name', i.name, 'unitPrice', i.unit_price,
        'quantity', i.quantity, 'note', i.note,
        'modifiers', coalesce((
          select jsonb_agg(jsonb_build_object(
            'name', m.name, 'priceDelta', m.price_delta) order by m.position)
          from public.order_item_modifiers m where m.order_item_id = i.id
        ), '[]'::jsonb)) order by i.position)
      from public.order_items i where i.order_id = o.id),
    'subtotal', o.subtotal,
    'discount', case when o.discount_type is not null then
      jsonb_build_object('type', o.discount_type, 'value', o.discount_value) end,
    'discountAmount', o.discount_amount,
    'taxPercent', o.tax_percent,
    'taxAmount', o.tax_amount,
    'total', o.total,
    'payment', jsonb_build_object('method', p.method, 'received', p.received,
      'change', p.change, 'paidAt', p.paid_at),
    'cashierId', o.cashier_id,
    'createdAt', o.created_at)
  from public.orders o join public.payments p on p.order_id = o.id
  where o.id = p_id
$$;
revoke all on function private.order_json(uuid) from public;

-- Bentuk masukan sama dengan NewOrder di src/services/contract.ts.
create function public.create_order(p_input jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_key text := p_input ->> 'idempotencyKey';
  v_type text := p_input ->> 'type';
  v_table text := btrim(coalesce(p_input ->> 'tableNumber', ''));
  v_customer text := btrim(coalesce(p_input ->> 'customerName', ''));
  v_discount jsonb := nullif(p_input -> 'discount', 'null'::jsonb);
  v_method text := p_input #>> '{payment,method}';
  v_today date := private.wib_date(now());
  v_existing public.orders;
  v_item jsonb;
  v_ids text[];
  v_product record;
  v_modifiers jsonb;
  v_invalid boolean;
  v_lines jsonb := '[]';
  v_position integer;
  v_value numeric;
  v_subtotal bigint := 0;
  v_cut bigint := 0;
  v_tax_percent numeric;
  v_tax bigint;
  v_total bigint;
  v_received bigint;
  v_order_id uuid;
  v_item_id uuid;
begin
  if private.user_role() is null then
    raise exception 'Sesi berakhir. Masuk lagi.';
  end if;
  if coalesce(v_key, '') = '' then
    raise exception 'Pesanan tidak sah. Muat ulang halaman.';
  end if;

  -- Satu per satu, supaya nomor urut dan kunci transaksi tidak berebut.
  perform pg_advisory_xact_lock(hashtext('ngopskuy.create_order'));

  select * into v_existing from public.orders where idempotency_key = v_key;
  if found then
    if v_existing.cashier_id <> v_uid then
      raise exception 'Pesanan tidak sah. Muat ulang halaman.';
    end if;
    return private.order_json(v_existing.id);
  end if;

  if jsonb_typeof(p_input -> 'items') is distinct from 'array'
    or jsonb_array_length(p_input -> 'items') = 0 then
    raise exception 'Keranjang masih kosong.';
  end if;
  if v_type is null or v_type not in ('takeaway', 'dine_in') then
    raise exception 'Jenis pesanan tidak sah.';
  end if;
  if v_type = 'dine_in' and v_table = '' then
    raise exception 'Isi nomor meja dulu.';
  end if;
  if v_method is null or v_method not in ('tunai', 'qris') then
    raise exception 'Metode bayar tidak sah.';
  end if;

  for v_item in select value from jsonb_array_elements(p_input -> 'items') loop
    if jsonb_typeof(v_item -> 'quantity') is distinct from 'number' then
      raise exception 'Jumlah item tidak sah.';
    end if;
    v_value := (v_item ->> 'quantity')::numeric;
    if v_value <> trunc(v_value) or v_value not between 1 and 99 then
      raise exception 'Jumlah item tidak sah.';
    end if;

    select p.id, p.name, p.price, p.is_sold_out,
      p.is_active and c.is_active as is_sold
    into v_product
    from public.products p join public.categories c on c.id = p.category_id
    where p.id = v_item ->> 'productId';
    if not found then
      raise exception 'Ada menu yang sudah dihapus. Periksa keranjang.';
    end if;
    if not v_product.is_sold then
      raise exception '%: Tidak dijual lagi.', v_product.name;
    end if;
    if v_product.is_sold_out then
      raise exception '%: Habis.', v_product.name;
    end if;

    select coalesce(array_agg(value), '{}') into v_ids
    from jsonb_array_elements_text(coalesce(v_item -> 'modifierIds', '[]'));

    select coalesce(jsonb_agg(jsonb_build_object(
      'name', m.name, 'priceDelta', m.price_delta)
      order by l.sort_order, m.sort_order), '[]')
    into v_modifiers
    from public.product_modifier_groups l
    join public.modifiers m on m.group_id = l.group_id
    where l.product_id = v_product.id and m.id = any (v_ids);

    -- Pilihan asing atau ganda, pilihan wajib kosong, atau terlalu banyak.
    select jsonb_array_length(v_modifiers) <> cardinality(v_ids)
      or coalesce(bool_or(
        (g.is_required and g.chosen = 0) or g.chosen > g.max_select), false)
    into v_invalid
    from (
      select mg.is_required, mg.max_select,
        count(m.id) filter (where m.id = any (v_ids)) as chosen
      from public.product_modifier_groups l
      join public.modifier_groups mg on mg.id = l.group_id
      left join public.modifiers m on m.group_id = mg.id
      where l.product_id = v_product.id
      group by mg.id
    ) g;
    if v_invalid then
      raise exception '%: Varian berubah, pilih ulang.', v_product.name;
    end if;

    v_subtotal := v_subtotal + v_value::bigint * (v_product.price + (
      select coalesce(sum((value ->> 'priceDelta')::bigint), 0)
      from jsonb_array_elements(v_modifiers)))::bigint;
    v_lines := v_lines || jsonb_build_object(
      'name', v_product.name, 'price', v_product.price,
      'quantity', v_value::integer, 'note', coalesce(v_item ->> 'note', ''),
      'modifiers', v_modifiers);
  end loop;

  if v_discount is not null then
    if coalesce(v_discount ->> 'type', '') not in ('percent', 'amount')
      or jsonb_typeof(v_discount -> 'value') is distinct from 'number' then
      raise exception 'Diskon tidak sah.';
    end if;
    v_value := (v_discount ->> 'value')::numeric;
    v_cut := least(greatest(round(case v_discount ->> 'type'
      when 'percent' then v_subtotal * round(v_value, 2) / 100
      else v_value end), 0), v_subtotal);
  end if;

  select tax_percent into strict v_tax_percent from public.settings;
  v_tax := round((v_subtotal - v_cut) * v_tax_percent / 100);
  v_total := v_subtotal - v_cut + v_tax;
  if to_jsonb(v_total) is distinct from p_input -> 'expectedTotal' then
    raise exception 'Harga baru saja berubah. Periksa total lagi.';
  end if;

  v_received := v_total;
  if v_method = 'tunai' then
    if jsonb_typeof(p_input #> '{payment,received}') is distinct from 'number'
      or (p_input #>> '{payment,received}')::numeric < v_total then
      raise exception 'Uang yang diterima kurang.';
    end if;
    v_received := (p_input #>> '{payment,received}')::numeric;
  end if;

  insert into public.orders (idempotency_key, order_date, number, type,
    table_number, customer_name, subtotal, discount_type, discount_value,
    discount_amount, tax_percent, tax_amount, total, cashier_id)
  values (v_key, v_today,
    (select coalesce(max(number), 0) + 1 from public.orders
      where order_date = v_today),
    v_type,
    case when v_type = 'dine_in' then v_table end,
    case when v_type = 'takeaway' then nullif(v_customer, '') end,
    v_subtotal,
    case when v_cut > 0 then v_discount ->> 'type' end,
    case when v_cut > 0 then (v_discount ->> 'value')::numeric end,
    v_cut, v_tax_percent, v_tax, v_total, v_uid)
  returning id into v_order_id;

  for v_item, v_position in
    select value, ordinality from jsonb_array_elements(v_lines) with ordinality
  loop
    insert into public.order_items
      (order_id, position, name, unit_price, quantity, note)
    values (v_order_id, v_position, v_item ->> 'name',
      (v_item ->> 'price')::integer, (v_item ->> 'quantity')::integer,
      v_item ->> 'note')
    returning id into v_item_id;
    insert into public.order_item_modifiers
      (order_item_id, position, name, price_delta)
    select v_item_id, ordinality, value ->> 'name',
      (value ->> 'priceDelta')::integer
    from jsonb_array_elements(v_item -> 'modifiers') with ordinality;
  end loop;

  insert into public.payments (order_id, method, received, change)
  values (v_order_id, v_method, v_received, v_received - v_total);

  return private.order_json(v_order_id);
end $$;

create function public.set_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if private.user_role() is null then
    raise exception 'Sesi berakhir. Masuk lagi.';
  end if;
  update public.orders
  set status = p_status, status_changed_at = now()
  where id = p_order_id and status <> p_status
    and private.can_see_order(created_at, status, status_changed_at);
end $$;

-- Satu-satunya perubahan menu yang boleh dilakukan kasir.
create function public.set_sold_out(p_product_id text, p_is_sold_out boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if private.user_role() is null then
    raise exception 'Sesi berakhir. Masuk lagi.';
  end if;
  update public.products set is_sold_out = p_is_sold_out
  where id = p_product_id;
end $$;

revoke all on function public.create_order(jsonb),
  public.set_order_status(uuid, text),
  public.set_sold_out(text, boolean) from public, anon;
grant execute on function public.create_order(jsonb),
  public.set_order_status(uuid, text),
  public.set_sold_out(text, boolean) to authenticated;
