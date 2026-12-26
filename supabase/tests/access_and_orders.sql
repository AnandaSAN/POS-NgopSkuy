-- Uji aturan akses dan create_order. Jalankan setelah migrasi dan seed.sql.
-- Selalu berakhir dengan kesalahan yang disengaja supaya semua perubahan batal:
-- "SEMUA UJI LOLOS" berarti berhasil, pesan lain berarti gagal.
do $$
declare
  kasir uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  asing uuid := gen_random_uuid();
  base jsonb := '{"idempotencyKey":"uji-1","type":"takeaway","tableNumber":"",
    "customerName":" Budi ","items":[{"productId":"espresso","modifierIds":[],
    "quantity":2,"note":""}],"discount":null,"expectedTotal":33000,
    "payment":{"method":"tunai","received":50000}}';
  r jsonb;
  r2 jsonb;
  c record;
  n integer;
  old_id uuid;
begin
  insert into auth.users (id) values (kasir), (admin), (asing);
  insert into public.profiles values (kasir, 'K', 'kasir'), (admin, 'A', 'admin');
  -- Pesanan kemarin yang sudah selesai, hanya boleh dilihat admin.
  insert into public.orders (idempotency_key, order_date, number, type, status,
    status_changed_at, subtotal, tax_percent, tax_amount, total, cashier_id, created_at)
  values ('uji-lama', private.wib_date(now()) - 2, 9001, 'takeaway', 'selesai',
    now() - interval '2 days', 100, 0, 0, 100, kasir, now() - interval '2 days')
  returning id into old_id;

  set local role authenticated;

  -- Akun tanpa profil tidak mendapat apa pun.
  perform set_config('request.jwt.claims', json_build_object('sub', asing)::text, true);
  assert (select count(*) from public.products) = 0, 'akun asing membaca menu';
  assert (select count(*) from public.orders) = 0, 'akun asing membaca pesanan';
  begin
    perform public.create_order(base);
    assert false, 'akun asing membuat pesanan';
  exception when raise_exception then null;
  end;

  -- Kasir
  perform set_config('request.jwt.claims', json_build_object('sub', kasir)::text, true);
  assert (select count(*) from public.products) = 20, 'kasir tidak bisa membaca menu';
  assert (select count(*) from public.profiles) = 1, 'kasir melihat profil lain';
  assert not exists (select 1 from public.orders where id = old_id),
    'kasir melihat transaksi lama';
  update public.products set price = 1;
  get diagnostics n = row_count;
  assert n = 0, 'kasir mengubah harga';
  update public.settings set tax_percent = 0;
  get diagnostics n = row_count;
  assert n = 0, 'kasir mengubah pajak';
  delete from public.modifier_groups;
  get diagnostics n = row_count;
  assert n = 0, 'kasir menghapus grup';
  begin
    insert into public.categories values ('x', 'X', 9);
    assert false, 'kasir menambah kategori';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set role = 'admin';
    assert false, 'kasir mengangkat diri jadi admin';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.orders set total = 0;
    assert false, 'pesanan diubah langsung';
  exception when insufficient_privilege then null;
  end;
  perform public.set_sold_out('latte', true);
  assert (select is_sold_out from public.products where id = 'latte'), 'tandai habis gagal';
  perform public.set_sold_out('latte', false);

  -- 2 x 15.000 + pajak 10% = 33.000, kembalian 17.000
  r := public.create_order(base);
  assert (r ->> 'subtotal')::int = 30000 and (r ->> 'taxAmount')::int = 3000
    and (r ->> 'total')::int = 33000 and (r #>> '{payment,change}')::int = 17000
    and r ->> 'status' = 'baru' and r ->> 'customerName' = 'Budi', r::text;
  -- Tombol bayar ditekan dua kali
  r2 := public.create_order(base);
  assert r = r2, 'transaksi ganda';
  assert (select count(*) from public.orders where idempotency_key = 'uji-1') = 1;

  -- Latte besar + oat: (26.000 + 5.000 + 8.000) x 3 = 117.000
  -- Diskon 12,5% = 14.625, pajak 10% x 102.375 = 10.237,5 -> 10.238
  r2 := public.create_order(base || '{"idempotencyKey":"uji-2","type":"dine_in",
    "tableNumber":" 7 ","items":[{"productId":"latte","quantity":3,"note":"es sedikit",
    "modifierIds":["suhu-1","ukuran-2","gula-1","tambahan-kopi-2"]}],
    "discount":{"type":"percent","value":12.5},"expectedTotal":112613,
    "payment":{"method":"qris","received":0}}');
  assert (r2 ->> 'discountAmount')::int = 14625 and (r2 ->> 'taxAmount')::int = 10238
    and (r2 #>> '{payment,received}')::int = 112613 and (r2 #>> '{payment,change}')::int = 0
    and r2 ->> 'tableNumber' = '7' and r2 -> 'customerName' = 'null'
    and jsonb_array_length(r2 #> '{items,0,modifiers}') = 4, r2::text;
  assert (r2 ->> 'number')::int = (r ->> 'number')::int + 1, 'nomor tidak berurutan';

  -- Diskon melebihi subtotal: total 0
  r2 := public.create_order(base || '{"idempotencyKey":"uji-3","expectedTotal":0,
    "discount":{"type":"amount","value":999999},"payment":{"method":"tunai","received":0}}');
  assert (r2 ->> 'discountAmount')::int = 30000 and (r2 ->> 'total')::int = 0, r2::text;

  -- Masukan yang harus ditolak beserta pesannya
  for c in select * from (values
    ('{"payment":{"method":"tunai","received":32999}}', '%kurang%'),
    ('{"expectedTotal":30000}', '%berubah%'),
    ('{"items":[]}', '%kosong%'),
    ('{"type":"dine_in","tableNumber":" "}', '%meja%'),
    ('{"items":[{"productId":"pisang","modifierIds":[],"quantity":1}]}', '%Habis%'),
    ('{"items":[{"productId":"tidak-ada","modifierIds":[],"quantity":1}]}', '%dihapus%'),
    ('{"items":[{"productId":"espresso","modifierIds":[],"quantity":0}]}', '%Jumlah%'),
    ('{"items":[{"productId":"espresso","modifierIds":[],"quantity":-1}]}', '%Jumlah%'),
    ('{"items":[{"productId":"espresso","modifierIds":[],"quantity":1.5}]}', '%Jumlah%'),
    ('{"items":[{"productId":"espresso","modifierIds":["ukuran-2"],"quantity":1}]}', '%Varian%'),
    ('{"items":[{"productId":"teh-melati","modifierIds":["suhu-1"],"quantity":1}]}', '%Varian%'),
    ('{"items":[{"productId":"teh-melati","modifierIds":["suhu-1","suhu-2","gula-1"],"quantity":1}]}', '%Varian%'),
    ('{"items":[{"productId":"kentang","modifierIds":["saus-3","saus-3"],"quantity":1}]}', '%Varian%')
  ) v (patch, message) loop
    begin
      perform public.create_order(base || '{"idempotencyKey":"uji-tolak"}' || c.patch::jsonb);
      assert false, 'seharusnya ditolak: ' || c.patch;
    exception when raise_exception then
      assert sqlerrm like c.message, c.patch || ' -> ' || sqlerrm;
    end;
  end loop;

  perform public.set_order_status((r ->> 'id')::uuid, 'diproses');
  assert (select status from public.orders where id = (r ->> 'id')::uuid) = 'diproses',
    'status tidak berubah';
  perform public.set_order_status(old_id, 'baru');

  -- Admin
  perform set_config('request.jwt.claims', json_build_object('sub', admin)::text, true);
  assert (select status from public.orders where id = old_id) = 'selesai',
    'kasir mengubah transaksi lama';
  update public.products set price = 99000 where id = 'espresso';
  get diagnostics n = row_count;
  assert n = 1, 'admin tidak bisa mengubah harga';
  update public.settings set tax_percent = 11;
  get diagnostics n = row_count;
  assert n = 1, 'admin tidak bisa mengubah pajak';
  assert (select unit_price from public.order_items where order_id = (r ->> 'id')::uuid) = 15000
    and (select total from public.orders where id = (r ->> 'id')::uuid) = 33000,
    'transaksi lama ikut berubah';

  -- Pengunjung yang belum masuk
  reset role;
  set local role anon;
  begin
    perform 1 from public.products;
    assert false, 'pengunjung membaca menu';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.create_order(base);
    assert false, 'pengunjung membuat pesanan';
  exception when insufficient_privilege then null;
  end;

  raise exception 'SEMUA UJI LOLOS';
end $$;
