# Ngopskuy POS

Website kasir untuk satu coffeeshop. Pesanan dibayar di kasir, lalu langsung muncul di layar barista. Kebutuhan ada di [PRD.md](PRD.md), tahapan pengerjaan di [PLANNING.md](PLANNING.md).

Dibuat dengan Next.js, TypeScript, Tailwind CSS, dan Supabase (database, login, realtime, dan foto menu).

## Mencoba

Buka [pos-ngopskuy.vercel.app](https://pos-ngopskuy.vercel.app). Halaman login punya tombol **Demo kasir** dan **Demo admin**.

1. Buka Kasir di satu perangkat dan Antrean di perangkat lain.
2. Pilih menu → Tambah → Bayar → Uang pas. Pesanannya muncul di Antrean.
3. Masuk sebagai admin untuk melihat Dashboard, mengubah menu, dan mengatur pajak.

Setelah dicoba, admin bisa mengembalikan semuanya lewat **Pengaturan → Kembalikan data demo**. Ini menghapus semua menu, pengaturan, dan transaksi saat itu, lalu mengisi transaksi contoh 14 hari terakhir. Jangan dipakai jika datanya sungguhan.

## Menjalankan sendiri

1. Buat proyek Supabase, lalu jalankan isi `supabase/migrations` sesuai urutan nama file.
2. Di dashboard Supabase, buat dua pengguna sesuai `src/lib/demo-accounts.ts`, lalu tambahkan barisnya di tabel `profiles` dengan peran `kasir` dan `admin`. Isi `is_locked` dengan `true`, supaya pengunjung tidak bisa mengganti email dan kata sandinya. Untuk menggantinya sendiri, ubah dulu `is_locked` menjadi `false` di dashboard.
3. Jalankan `supabase/seed.sql`.
4. Salin `.env.example` menjadi `.env.local` dan isi nilainya.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Pengujian

```bash
npm test           # perhitungan dan logika
npm run typecheck
npm run lint
npm run build
npm run test:e2e   # alur F1–F12 di Chrome, jalankan build dulu
```

`test:e2e` **mengosongkan database** di `.env.local` lalu mengisinya dengan data demo, sebelum dan sesudah pengujian. Untuk menguji versi publik, isi `E2E_BASE_URL` dengan alamatnya.

Uji aturan akses dan fungsi database ada di `supabase/tests`, dijalankan lewat SQL Editor. Semua perubahannya dibatalkan otomatis. Uji sinyal di `backend.sql` baru bisa lolos setelah aplikasi pernah dibuka dan masuk sekali.

## Publikasi ke Vercel

1. Di Vercel, pilih Add New → Project, lalu impor repositori ini.
2. Isi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dengan nilai dari `.env.local`.
3. Deploy. Server ditempatkan di Singapura lewat `vercel.json`, dekat dengan databasenya.

## Catatan

Foto menu di `public/menu` berasal dari [Unsplash](https://unsplash.com/license) dan hanya contoh. Ganti dengan foto produk sendiri sebelum dipakai di toko. Komponen dasar bisa dilihat di `/komponen`.
