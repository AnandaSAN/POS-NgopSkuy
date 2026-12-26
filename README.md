# Ngopskuy POS

Website kasir untuk satu coffeeshop. Kebutuhan ada di [PRD.md](PRD.md), tahapan pengerjaan di [PLANNING.md](PLANNING.md).

Data, login, sinyal realtime, dan foto menu memakai Supabase. Salin `.env.example` menjadi `.env.local` lalu isi nilainya. Untuk proyek Supabase baru, jalankan isi `supabase/migrations` sesuai urutan, lalu `supabase/seed.sql`. Akun dan profilnya dibuat lewat dashboard Supabase.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # uji perhitungan dan data contoh
npm run lint
npm run typecheck
npm run build
```

Halaman login punya tombol akun demo untuk kasir dan admin. Datanya ada di `src/lib/demo-accounts.ts`.

Uji database ada di `supabase/tests`. Uji sinyal di `backend.sql` baru bisa lolos setelah aplikasi pernah dibuka dan masuk sekali, karena tabel sinyal disiapkan Supabase saat perangkat pertama tersambung.

Komponen dasar bisa dilihat di `/komponen`.

Foto menu di `public/menu` berasal dari [Unsplash](https://unsplash.com/license) dan hanya contoh. Ganti dengan foto produk sendiri sebelum dipakai di toko.
