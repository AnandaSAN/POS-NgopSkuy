# Ngopskuy POS

Website kasir untuk satu coffeeshop. Kebutuhan ada di [PRD.md](PRD.md), tahapan pengerjaan di [PLANNING.md](PLANNING.md).

Saat ini di tahap tampilan: data masih contoh dan disimpan di browser.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # uji perhitungan dan data contoh
npm run lint
npm run typecheck
npm run build
```

Halaman login punya tombol akun demo untuk kasir dan admin. Datanya ada di `src/lib/demo-accounts.ts`.

Komponen dasar bisa dilihat di `/komponen`.
