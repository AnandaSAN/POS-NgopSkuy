-- Uji data demo. Jalankan setelah ada akun kasir dan admin.
-- Selalu berakhir dengan kesalahan yang disengaja supaya semua perubahan batal:
-- "SEMUA UJI LOLOS" berarti berhasil, pesan lain berarti gagal.
do $$
declare
  kasir uuid := (select id from public.profiles where role = 'kasir' limit 1);
  admin uuid := (select id from public.profiles where role = 'admin' limit 1);
  n integer;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', kasir)::text, true);
  begin
    perform public.reset_demo_data();
    assert false, 'kasir mengembalikan data demo';
  exception when raise_exception then assert sqlerrm like 'Hanya admin%', sqlerrm;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', admin)::text, true);
  perform public.save_category('{"id":"x","name":"Buatan pengunjung","isActive":true}');
  perform public.reset_demo_data();
  reset role;

  assert (select count(*) from public.categories) = 5, 'kategori tidak kembali';
  assert (select count(*) from public.products) = 20, 'menu tidak kembali';
  assert (select string_agg(id, ',' order by id) from public.products
    where is_sold_out) = 'cold-brew,pisang', 'tanda habis tidak kembali';
  assert (select count(distinct order_date) from public.orders) between 13 and 15,
    'transaksi tidak tersebar 14 hari';
  assert not exists (select 1 from public.orders
    where created_at > now() or status_changed_at > now()), 'transaksi di masa depan';
  assert (select count(*) from public.orders where status <> 'selesai') = 3,
    'pesanan berjalan bukan 3';

  -- Uang di setiap transaksi harus cocok dengan itemnya.
  select count(*) into n
  from public.orders o join public.payments p on p.order_id = o.id
  where o.subtotal <> (
      select sum(i.quantity * (i.unit_price + (
        select coalesce(sum(m.price_delta), 0)
        from public.order_item_modifiers m where m.order_item_id = i.id)))
      from public.order_items i where i.order_id = o.id)
    or o.tax_amount <> round((o.subtotal - o.discount_amount) * o.tax_percent / 100)
    or p.change <> p.received - o.total;
  assert n = 0, n || ' transaksi salah hitung';

  raise exception 'SEMUA UJI LOLOS';
end $$;
