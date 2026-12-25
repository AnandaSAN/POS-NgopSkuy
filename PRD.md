# PRD: Website POS Coffeeshop

2026-12-25

## Ringkasan

Website kasir (POS) untuk satu coffeeshop, dibuat sebagai proyek tugas/portofolio. Pesanan dibuat dan dibayar di kasir, lalu langsung muncul di layar barista. Nama brand: **Ngopskuy**.

## Masalah yang diselesaikan

- Pesanan kopi punya banyak variasi (suhu, ukuran, gula, tambahan), sehingga mudah salah catat.
- Pesanan dari kasir ke barista sering disampaikan lisan atau lewat kertas.
- Pemilik sulit melihat omzet dan menu terlaris jika pencatatan manual.

## Tujuan dan ukuran keberhasilan

| Tujuan | Ukuran keberhasilan |
| --- | --- |
| Kasir melayani cepat | 1 menu dengan varian bawaan selesai dibayar tunai dalam maksimal 4 ketukan |
| Barista segera tahu pesanan baru | Pesanan muncul di layar barista dalam 2 detik |
| Perhitungan akurat | Total, pajak, diskon, dan kembalian benar pada semua skenario uji |
| Layak dipamerkan | Penilai bisa mencoba alur lengkap dengan akun demo tanpa bantuan |

## Pengguna dan hak akses

Ada dua peran akun: **kasir** dan **admin**. Barista memakai layar antrean dengan akun kasir.

| Kemampuan | Kasir | Admin |
| --- | --- | --- |
| Membuat pesanan dan menerima pembayaran | Ya | Ya |
| Mengubah status antrean barista | Ya | Ya |
| Menandai menu habis | Ya | Ya |
| Melihat riwayat transaksi | Hari ini | Semua |
| Mengelola menu, varian, dan pengaturan | Tidak | Ya |
| Melihat dashboard | Tidak | Ya |

## Ruang lingkup

**Termasuk:** login, kelola menu dan varian, kasir, pembayaran tunai dan QRIS simulasi, struk, antrean barista, riwayat transaksi, dashboard, pengaturan toko dan pajak.

**Tidak termasuk:** stok bahan baku, member dan poin, multi-cabang, payment gateway asli, mode offline, pesan lewat QR, pembatalan dan refund, shift kasir.

**Anggapan:** satu cabang, dipakai di tablet atau laptop, selalu online, dikerjakan satu orang.

## Alur pengguna

```mermaid
flowchart LR
    subgraph Kasir
        A[Pilih menu dan varian] --> B[Lengkapi pesanan: jenis, meja, diskon]
        B --> C[Bayar: tunai atau QRIS]
        C --> D[Struk]
    end
    subgraph Barista
        E[Baru] --> F[Diproses] --> G[Selesai]
    end
    C --> E
```

Pesanan dibayar lebih dulu, baru dikerjakan. Barista memindahkan statusnya dari Baru ke Diproses, lalu Selesai.

## Kebutuhan fitur

Setiap fitur dianggap selesai jika kriteria penerimaannya terpenuhi.

| Kode | Fitur | Kriteria penerimaan |
| --- | --- | --- |
| F1 | Login | Email dan kata sandi. Halaman admin tidak bisa dibuka oleh kasir. |
| F2 | Kelola menu | Admin bisa tambah, ubah, dan nonaktifkan kategori dan produk. Menu habis tidak bisa dipesan. |
| F3 | Varian dan tambahan | Grup pilihan bisa wajib atau opsional, tunggal atau banyak, dengan tambahan harga dan pilihan bawaan. |
| F4 | Keranjang | Bisa ubah jumlah, hapus item, dan tambah catatan. Total diperbarui otomatis. |
| F5 | Jenis pesanan | Dine-in wajib nomor meja. Takeaway adalah pilihan bawaan, nama pelanggan opsional. |
| F6 | Diskon | Satu diskon per transaksi, berupa persen atau rupiah, tidak melebihi subtotal. |
| F7 | Pembayaran | Tunai punya tombol uang pas, menghitung kembalian, dan menolak uang kurang. QRIS menampilkan kode simulasi dengan tombol konfirmasi. |
| F8 | Struk | Berisi nomor pesanan, item dan varian, diskon, pajak, total, dan metode bayar. Bisa dicetak dari browser. |
| F9 | Antrean barista | Pesanan lunas masuk otomatis. Status: Baru, Diproses, Selesai. |
| F10 | Riwayat transaksi | Bisa dicari menurut tanggal dan nomor pesanan, serta dibuka detailnya. |
| F11 | Dashboard | Omzet, jumlah transaksi, menu terlaris, dan metode bayar untuk rentang tanggal. |
| F12 | Pengaturan | Admin mengatur nama toko, alamat, dan persentase pajak. |

### Aturan perhitungan

1. Harga item = (harga dasar + tambahan) × jumlah.
2. Subtotal = jumlah semua harga item.
3. Pajak = persentase pajak × (subtotal − diskon), dibulatkan ke rupiah terdekat.
4. Total = subtotal − diskon + pajak.

## Halaman

| Halaman | Isi utama | Akses |
| --- | --- | --- |
| Login | Form masuk dan tombol akun demo | Semua |
| Kasir | Kategori dan menu di kiri, keranjang di kanan | Kasir, admin |
| Antrean | Kolom Baru, Diproses, Selesai | Kasir, admin |
| Riwayat | Daftar transaksi dan detail struk | Kasir, admin |
| Dashboard | Ringkasan penjualan dan grafik | Admin |
| Kelola menu | Kategori, produk, varian | Admin |
| Pengaturan | Profil toko dan pajak | Admin |

## Kebutuhan non-fungsional

- **Kecepatan:** halaman kasir siap dipakai dalam 3 detik pada koneksi normal.
- **Tampilan:** nyaman di tablet landscape (1024 px ke atas) dan laptop.
- **Keamanan:** hak akses diperiksa di server dan database, bukan hanya disembunyikan di tampilan.
- **Keandalan:** tombol bayar yang ditekan dua kali tidak membuat transaksi ganda.
- **Bahasa dan format:** antarmuka berbahasa Indonesia, harga dalam rupiah, waktu setempat.

## Teknologi

- **Frontend:** Next.js, TypeScript, Tailwind CSS.
- **Backend:** Supabase untuk database PostgreSQL, login, dan pembaruan realtime.
- **Hosting:** Vercel.

## Struktur data

| Tabel | Kolom penting | Hubungan |
| --- | --- | --- |
| profiles | nama, peran | 1 per akun login |
| categories | nama, urutan | punya banyak products |
| products | nama, harga, foto, aktif, habis | milik 1 category |
| modifier_groups | nama, wajib, maksimal pilihan | punya banyak modifiers |
| modifiers | nama, tambahan harga | milik 1 modifier_group |
| product_modifier_groups | product_id, group_id | menghubungkan produk dan grup varian |
| orders | nomor, jenis, meja atau nama, status, subtotal, diskon, pajak, total | dibuat oleh 1 profile |
| order_items | nama, harga saat dijual, jumlah, catatan | milik 1 order |
| order_item_modifiers | nama, tambahan harga saat dijual | milik 1 order_item |
| payments | metode, jumlah diterima, kembalian, waktu | 1 per order |
| settings | nama toko, alamat, persentase pajak | 1 baris |

Nama dan harga disalin ke data pesanan, sehingga perubahan menu tidak mengubah transaksi lama.

## Rencana pengerjaan

Urutan ini membuat aplikasi sudah bisa didemokan sejak tahap 3. Tenggat belum ditentukan.

1. Desain tampilan dan struktur database.
2. Login, hak akses, dan kelola menu.
3. Kasir, pembayaran, dan struk.
4. Antrean barista realtime.
5. Riwayat, dashboard, dan pengaturan.
6. Data contoh, pengujian, README, dan publikasi.

## Risiko

| Risiko | Penanganan |
| --- | --- |
| Fitur melebar sehingga tidak selesai | Kerjakan hanya F1 sampai F12 lebih dulu |
| Varian menu membuat data rumit | Uji struktur varian dengan 5 menu nyata sebelum membuat halaman kasir |
| Data demo diubah pengunjung | Sediakan cara mengembalikan data contoh |

## Pengembangan lanjutan

Stok berdasarkan resep, shift kasir, pembatalan dan refund, member dan poin, payment gateway asli, pesan lewat QR, mode offline, multi-cabang.
