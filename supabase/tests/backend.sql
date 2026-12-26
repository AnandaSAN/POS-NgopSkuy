-- Uji fungsi baca, simpan, realtime, dan foto. Jalankan setelah seed.sql.
-- Selalu berakhir dengan kesalahan yang disengaja supaya semua perubahan batal:
-- "SEMUA UJI LOLOS" berarti berhasil, pesan lain berarti gagal.
do $$
declare
  kasir uuid := gen_random_uuid();
  admin uuid := gen_random_uuid();
  asing uuid := gen_random_uuid();
  statement text;
  r jsonb;
  n integer;
  v_id uuid;
  v_item uuid;
  o record;
begin
  insert into auth.users (id) values (kasir), (admin), (asing);
  insert into public.profiles values (kasir, 'K', 'kasir'), (admin, 'A', 'admin');

  -- Tahun 2001 supaya tidak tercampur transaksi asli.
  -- Pesanan kedua: 17.30 UTC = 00.30 WIB hari berikutnya.
  for o in select * from (values
    ('u1', '2001-01-08 03:00+00', 'selesai', 10000, 0, 'tunai', 1),
    ('u2', '2001-01-09 17:30+00', 'selesai', 30000, 5000, 'qris', 3),
    ('u3', '2001-01-10 03:00+00', 'baru', 20000, 0, 'tunai', 2)
  ) v (key, at, status, subtotal, cut, method, quantity) loop
    insert into public.orders (idempotency_key, order_date, number, type, status,
      created_at, status_changed_at, subtotal, discount_type, discount_value,
      discount_amount, tax_percent, tax_amount, total, cashier_id)
    values (o.key, private.wib_date(o.at::timestamptz), 900 + o.quantity,
      'takeaway', o.status, o.at::timestamptz, o.at::timestamptz, o.subtotal,
      case when o.cut > 0 then 'amount' end, nullif(o.cut, 0),
      o.cut, 0, 0, o.subtotal - o.cut, kasir)
    returning id into v_id;
    insert into public.order_items (order_id, position, name, unit_price, quantity)
    values (v_id, 1, case o.key when 'u1' then 'A' else 'B' end, 1, o.quantity)
    returning id into v_item;
    insert into public.payments (order_id, method, received, change)
    values (v_id, o.method, o.subtotal, 0);
  end loop;

  set local role authenticated;

  -- Akun tanpa profil ditolak di semua fungsi pesanan.
  perform set_config('request.jwt.claims', json_build_object('sub', asing)::text, true);
  assert public.get_catalog() -> 'products' = '[]', 'akun asing membaca menu';
  foreach statement in array array['select public.get_queue()',
    $q$select public.get_orders('2001-01-01', '2001-01-31')$q$] loop
    begin
      execute statement;
      assert false, 'akun asing: ' || statement;
    exception when raise_exception then assert sqlerrm like 'Sesi%', sqlerrm;
    end;
  end loop;

  -- Kasir ditolak di semua fungsi admin.
  perform set_config('request.jwt.claims', json_build_object('sub', kasir)::text, true);
  foreach statement in array array[
    $q$select public.get_sales_summary('2001-01-01', '2001-01-31', 'day')$q$,
    $q$select public.save_category('{"id":"x","name":"X","isActive":true}')$q$,
    $q$select public.move_category('teh', 1)$q$,
    $q$select public.save_product('{"id":"latte","categoryId":"kopi","name":"L","price":1,"isActive":true,"modifierGroupIds":[]}')$q$,
    $q$select public.save_modifier_group('{"id":"x","name":"X","isRequired":true,"maxSelect":1,"modifiers":[]}')$q$,
    $q$select public.delete_modifier_group('suhu')$q$,
    $q$select public.save_settings('{"storeName":"X","address":"","taxPercent":0}')$q$
  ] loop
    begin
      execute statement;
      assert false, 'kasir: ' || statement;
    exception when raise_exception then assert sqlerrm like 'Hanya admin%', sqlerrm;
    end;
  end loop;
  begin
    insert into storage.objects (bucket_id, name) values ('menu', 'x.jpg');
    assert false, 'kasir mengunggah foto';
  exception when insufficient_privilege then null;
  end;
  assert not jsonb_path_exists(public.get_orders('2001-01-01', '2001-01-31'),
    '$[*] ? (@.idempotencyKey starts with "u")'), 'kasir membaca riwayat lama';
  r := public.get_queue();
  assert r #>> '{baru,0,idempotencyKey}' = 'u3', 'pesanan lama yang belum selesai hilang';
  assert not jsonb_path_exists(r, '$.selesai[*] ? (@.idempotencyKey == "u1")'),
    'pesanan selesai kemarin masih tampil';

  -- Admin
  perform set_config('request.jwt.claims', json_build_object('sub', admin)::text, true);
  r := public.get_orders('2001-01-10', '2001-01-10');
  assert jsonb_array_length(r) = 2 and r #>> '{0,idempotencyKey}' = 'u3'
    and r #>> '{1,idempotencyKey}' = 'u2', 'hari WIB salah: ' || r;

  -- 9-10 Jan: (30.000 - 5.000) + 20.000 = 45.000. Sebelumnya 7-8 Jan: 10.000,
  -- tetapi belum ada data sampai 7 Jan sehingga tidak dibandingkan.
  r := public.get_sales_summary('2001-01-09', '2001-01-10', 'day');
  assert (r ->> 'revenue')::int = 45000 and (r ->> 'count')::int = 2
    and r -> 'previous' = 'null'
    and r -> 'periods' = '[{"key":"2001-01-10","revenue":45000,"count":2}]'
    and r -> 'topProducts' = '[{"name":"B","quantity":5}]'
    and r -> 'payments' = '[{"method":"tunai","revenue":20000,"count":1},
      {"method":"qris","revenue":25000,"count":1}]', r::text;
  r := public.get_sales_summary('2001-01-09', '2001-01-09', 'hour');
  assert (r ->> 'count')::int = 0 and r -> 'periods' = '[]'
    and r -> 'previous' = '{"revenue":10000,"count":1}', r::text;
  r := public.get_sales_summary('2001-01-10', '2001-01-10', 'hour');
  assert r #>> '{periods,0,key}' = '2001-01-10T00'
    and r #>> '{periods,1,key}' = '2001-01-10T10', r::text;

  -- Kategori: baru di akhir, urutan awal kopi, kopi-susu, non-kopi, teh, makanan
  perform public.save_category('{"id":"x","name":" Baru ","isActive":true}');
  perform public.move_category('x', -1);
  perform public.move_category('kopi', -1);
  assert (select string_agg(id, ',' order by sort_order) from public.categories)
    = 'kopi,kopi-susu,non-kopi,teh,x,makanan', 'urutan kategori salah';
  perform public.move_category('kopi', 1);
  assert (select string_agg(id, ',' order by sort_order) from public.categories)
    = 'kopi-susu,kopi,non-kopi,teh,x,makanan', 'urutan kategori salah';
  begin
    perform public.save_category('{"id":"y","name":"KOPI","isActive":true}');
    assert false, 'nama kategori kembar diterima';
  exception when unique_violation then null;
  end;

  -- Produk: tanda habis bertahan, urutan varian mengikuti masukan
  assert public.save_product('{"id":"pisang","categoryId":"x","name":" Pisang ",
    "price":17000,"isActive":true,"photoUrl":"baru.jpg",
    "modifierGroupIds":["saus","tidak-ada","gula"]}') = '/menu/pisang.webp',
    'foto lama tidak dikembalikan';
  select p into r from jsonb_array_elements(public.get_catalog() -> 'products') p
  where p ->> 'id' = 'pisang';
  assert r = '{"id":"pisang","categoryId":"x","name":"Pisang","price":17000,
    "photoUrl":"baru.jpg","isActive":true,"isSoldOut":true,
    "modifierGroupIds":["saus","gula"]}', r::text;

  -- Varian: pilihan lama hilang, sisanya berurutan
  perform public.save_modifier_group('{"id":"suhu","name":"Suhu","isRequired":true,
    "maxSelect":1,"modifiers":[
      {"id":"suhu-2","name":"Panas","priceDelta":0,"isDefault":true},
      {"id":"suhu-9","name":"Hangat","priceDelta":500,"isDefault":false}]}');
  assert (select string_agg(id, ',' order by sort_order) from public.modifiers
    where group_id = 'suhu') = 'suhu-2,suhu-9', 'pilihan varian salah';
  perform public.delete_modifier_group('suhu');
  assert not exists (select 1 from public.product_modifier_groups
    where group_id = 'suhu'), 'varian masih terhubung ke produk';

  perform public.save_settings('{"storeName":" Toko ","address":"","taxPercent":11.5}');
  assert (select store_name = 'Toko' and tax_percent = 11.5 from public.settings),
    'pengaturan tidak tersimpan';
  insert into storage.objects (bucket_id, name) values ('menu', 'x.jpg');

  -- Tabel sinyal baru siap setelah aplikasi pernah tersambung sekali.
  -- Sinyal realtime: pegawai boleh mendengar, akun asing tidak
  perform set_config('realtime.topic', 'pos', true);
  select count(*) into n from realtime.messages where topic = 'pos';
  assert n > 0, 'sinyal tidak terkirim';
  perform set_config('request.jwt.claims', json_build_object('sub', asing)::text, true);
  select count(*) into n from realtime.messages;
  assert n = 0, 'akun asing mendengar sinyal';

  raise exception 'SEMUA UJI LOLOS';
end $$;
