# Planning: Ngopskuy POS

Turunan dari [PRD.md](PRD.md), 2026-12-25.

## Strategi

Semua tampilan dibuat dulu dan bisa diklik dengan data contoh. Setelah tampilannya disetujui, barulah Supabase dipasang.

Bedanya dengan urutan di PRD: PRD mengerjakan tampilan dan backend per fitur, sedangkan di sini seluruh tampilan (tahap 0–3) selesai sebelum backend (tahap 4–5). Ruang lingkup tetap F1–F12.

Supaya tampilan tidak perlu dibongkar saat backend masuk, ada tiga aturan:

1. **Halaman tidak mengambil data langsung.** Semua lewat satu lapisan `services`. Awalnya berisi data contoh, nanti isinya diganti Supabase.
2. **Tipe data mengikuti tabel di PRD sejak awal**, termasuk salinan nama dan harga di pesanan.
3. **Rumus hitung berdiri sendiri** di `lib/pricing.ts` dan diuji sejak tahap tampilan.

Selama tahap tampilan, data disimpan di browser (localStorage) dan disinkronkan antar-tab. Jadi alur kasir ke barista sudah bisa dicoba dengan dua tab tanpa server.

## Tahapan

### Tahap 0: Fondasi

- [x] Siapkan Next.js, TypeScript, Tailwind CSS, dan Git
- [x] Tentukan warna, huruf, dan komponen dasar (tombol, input, dialog, badge, tabel, notifikasi)
- [x] Buat tipe data dan data contoh: 5 menu nyata dengan varian berbeda-beda, lalu lengkapi menjadi sekitar 20 menu
- [x] Buat `lib/pricing.ts` beserta pengujiannya
- [x] Buat kerangka navigasi sesuai peran kasir dan admin

**Selesai jika:** aplikasi berjalan, navigasi tampil, dan semua uji perhitungan lolos.

### Tahap 1: Tampilan Kasir (F3–F8)

Dikerjakan pertama karena paling rumit dan menentukan gaya halaman lain.

- [x] Kategori, pencarian, dan daftar menu, termasuk tampilan menu habis
- [x] Dialog varian: wajib/opsional, tunggal/banyak, pilihan bawaan sudah terpilih
- [x] Keranjang: jumlah, hapus, catatan, takeaway/dine-in, diskon
- [x] Pembayaran tunai (uang pas, kembalian, tolak uang kurang) dan QRIS simulasi
- [x] Struk dan tampilan cetaknya

Target 4 ketukan: **pilih menu → Tambah → Bayar → Uang pas**. Artinya, "Uang pas" langsung menyelesaikan transaksi tanpa konfirmasi tambahan.

**Selesai jika:** alur di atas tepat 4 ketukan, nyaman di layar 1024 px, dan ketuk ganda tidak membuat dua transaksi.

> **Titik persetujuan 1:** kamu mencoba halaman Kasir dan menyetujui gayanya sebelum halaman lain dibuat.

### Tahap 2: Tampilan operasional (F1, F9, F10)

- [x] Login dengan tombol akun demo kasir dan admin (masih simulasi)
- [x] Antrean: kolom Baru, Diproses, Selesai, dengan varian dan catatan yang mudah dibaca dari jauh
- [x] Riwayat: cari menurut tanggal dan nomor pesanan, buka detail, cetak ulang struk

**Selesai jika:** pesanan yang dibayar di tab Kasir muncul di tab Antrean dan tercatat di Riwayat.

### Tahap 3: Tampilan admin (F2, F3, F11, F12)

- [x] Kelola kategori dan produk: tambah, ubah, nonaktifkan, tandai habis
- [x] Tandai menu habis dari halaman Kasir, karena PRD membolehkan kasir melakukannya
- [x] Kelola grup varian dan hubungkan ke produk
- [x] Dashboard: omzet, jumlah transaksi, menu terlaris, metode bayar, rentang tanggal
- [x] Pengaturan toko dan pajak
- [x] Rapikan keadaan kosong, memuat, dan gagal di semua halaman

**Selesai jika:** perubahan menu dan pajak langsung terlihat di Kasir, sedangkan transaksi lama tidak berubah.

> **Titik persetujuan 2:** seluruh tampilan disetujui. Sesudah ini baru backend disentuh.

### Tahap 4: Database dan keamanan

- [ ] Buat proyek Supabase, tabel, dan data contoh
- [ ] Login asli dan pemeriksaan peran di server
- [ ] Aturan akses database (RLS) untuk setiap tabel
- [ ] Satu fungsi database untuk membuat pesanan: mengecek menu habis, menghitung ulang harga, lalu menyimpan pesanan dan pembayaran sekaligus
- [ ] Kunci unik per transaksi untuk mencegah pembayaran ganda

**Selesai jika:** akun kasir ditolak saat mencoba data admin langsung ke database, bukan hanya lewat tampilan.

### Tahap 5: Sambungkan tampilan ke backend

- [ ] Ganti data contoh per bagian: login → menu → kasir → antrean → riwayat → dashboard → pengaturan
- [ ] Antrean realtime, termasuk memuat ulang data setelah koneksi terputus
- [ ] Unggah foto produk

**Selesai jika:** pesanan muncul di perangkat barista lain dalam 2 detik.

### Tahap 6: Pengujian dan publikasi

- [ ] Uji semua kriteria F1–F12 dan alur lengkap secara otomatis
- [ ] Cara mengembalikan data demo
- [ ] README, akun demo, dan publikasi ke Vercel
- [ ] Cek halaman kasir siap dalam 3 detik di versi publik

## Struktur folder

```text
src/
  app/
    login/
    (app)/          kasir, antrean, riwayat
      admin/        dashboard, menu, pengaturan
  components/
    ui/             komponen dasar
    kasir/ antrean/ riwayat/ admin/
  lib/              pricing.ts, format rupiah dan tanggal
  services/         kontrak data, versi contoh, versi Supabase
  types/
supabase/           tabel, aturan akses, data contoh (mulai tahap 4)
```

## Tambahan untuk struktur data PRD

Kolom ini belum ada di PRD, tetapi dibutuhkan oleh fiturnya:

| Tabel | Tambahan | Alasan |
| --- | --- | --- |
| categories | aktif | F2: kategori bisa dinonaktifkan |
| modifiers | bawaan, urutan | F3: ada pilihan bawaan |
| orders | jenis dan nilai diskon, persentase pajak | Struk lama tetap benar setelah pajak diubah |
| orders | waktu perubahan status | Urutan kolom Selesai di Antrean |
| orders | waktu dibuat, kunci transaksi | Riwayat, dashboard, dan pencegahan transaksi ganda |

## Keputusan yang perlu dikonfirmasi

PRD belum mengatur hal berikut. Kolom usulan akan dipakai jika tidak ada perubahan.

| Hal | Usulan | Paling lambat |
| --- | --- | --- |
| Gaya visual | Terang, kontras tinggi, satu warna utama; diputuskan lewat halaman Kasir | Titik persetujuan 1 |
| Pembulatan diskon persen | Ke rupiah terdekat, sama seperti pajak | Tahap 0 |
| Pajak awal | 10%, bisa diubah admin | Tahap 0 |
| Nomor pesanan | Mulai lagi dari 001 setiap hari, dibedakan dengan tanggal | Tahap 1 |
| Riwayat kasir "hari ini" | Semua transaksi toko hari ini, bukan hanya miliknya | Tahap 2 |
| Pesanan kemarin yang belum selesai | Tetap tampil di Antrean | Tahap 2 |
| Omzet di dashboard | Subtotal − diskon, tanpa pajak | Tahap 3 |
| Cara menandai habis di Kasir | Tombol "Atur habis", lalu ketuk menunya | Disepakati |
| Menu habis tersedia lagi | Diubah manual, tidak otomatis saat ganti hari | Disepakati |
| Varian yang tidak dijual lagi | Dihapus, tanpa status nonaktif | Disepakati |
| Zona waktu | WIB | Tahap 0 |
| Pembuatan akun | Disiapkan lewat Supabase, tanpa halaman kelola pengguna | Tahap 4 |
