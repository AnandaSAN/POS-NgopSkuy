-- Data contoh, isinya sama dengan src/services/mock/seed.ts.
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
