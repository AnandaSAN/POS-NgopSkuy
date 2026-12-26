@AGENTS.md

<!--
Catatan untuk pengelola (tidak ikut dibaca Claude):
- Baris @AGENTS.md wajib ada. Tanpa itu, Claude Code berhenti membaca AGENTS.md karena file ini ada.
- Isi hanya hal yang tidak bisa Claude ketahui dari kode. Jaga di bawah 200 baris.
- Sumber: https://code.claude.com/docs/en/best-practices
          https://code.claude.com/docs/en/memory
          https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6
-->

# Ngopskuy POS

Kebutuhan ada di `PRD.md`, tahapan dan keputusan di `PLANNING.md`. Balasan ke pengguna dan teks di aplikasi memakai bahasa Indonesia.

## Perintah pengecekan

- Semua uji: `npm test`
- Satu file uji: `npx vitest run src/lib/pricing.test.ts`
- Tipe: `npm run typecheck`
- Lint: `npm run lint`
- Build: `npm run build`
- Alur F1–F12 di Chrome: `npm run test:e2e`, setelah build. Ini mengosongkan database Supabase lalu mengisinya dengan data demo, jadi tanya pengguna dulu.

## Kapan dan seberapa banyak mengecek

Pengguna ingin hemat token: cek secukupnya sesuai perubahan, jangan berulang-ulang.

- Selama mengerjakan, jalankan hanya file uji yang terkait, dan hanya setelah logikanya berubah.
- Di akhir pekerjaan, jalankan semua uji, typecheck, dan lint satu kali, bersamaan dalam satu perintah. Ulangi hanya yang gagal, setelah diperbaiki.
- Jangan mengulang pengecekan yang sudah lolos jika kodenya tidak berubah lagi sejak itu, termasuk sebelum commit.
- Perubahan dokumen saja tidak perlu pengecekan apa pun.
- Build satu kali di akhir, hanya jika mengubah halaman, layout, konfigurasi, atau dependensi. Aturan prerender Next.js hanya ketahuan saat build.
- Browser satu kali di akhir, hanya jika alur atau tata letak berubah. Pakai ukuran 1024×768, cek bagian yang berubah saja, dan utamakan membaca teks halaman daripada screenshot. Perubahan kecil seperti teks atau warna tidak perlu dibuka di browser.
- Saat melapor, cukup tulis perintah dan hasil singkatnya, misalnya "38 uji lolos". Sebutkan yang belum dicek.

## Menulis uji

- Perbaikan bug dimulai dari uji yang gagal karena bug itu, baru kodenya diperbaiki.
- Jika uji gagal, cari penyebabnya di kode. Ubah nilai yang diharapkan hanya jika kebutuhannya memang berubah, dan sebutkan perubahan itu di laporan.
- Nilai yang diharapkan dihitung dari aturan di `PRD.md`, bukan disalin dari keluaran kode.
- Perubahan pada harga, diskon, pajak, service, kembalian, atau pembuatan pesanan selalu disertai uji, termasuk kasus batasnya.
- Uji perilaku yang penting bagi kasir. Tidak perlu uji untuk kasus yang tidak mungkin terjadi atau untuk gaya tampilan.

## Jebakan di project ini

- Vitest hanya membaca `src/**/*.test.ts`. File `.test.tsx` dilewati tanpa peringatan, dan belum ada DOM untuk menguji komponen. Karena itu logika ditaruh di `src/lib` atau `src/services`, dan alur di layar diuji di `e2e`.
- Uang selalu rupiah bulat. Persentase dihitung lewat `percentOf`, karena perkalian desimal biasa bisa salah bulat.
- Halaman hanya boleh mengambil data lewat `src/services`. Aplikasi memakai `src/services/supabase`, sedangkan `mock` hanya untuk uji.
- Perubahan database ditulis sebagai migrasi baru di `supabase/migrations`. Tabel baru yang tampil di aplikasi perlu pemicu `announce_change`, supaya perangkat lain ikut memuat ulang.
- Pakai `createId` untuk membuat id. `crypto.randomUUID` tidak tersedia saat aplikasi dibuka lewat alamat IP di jaringan toko.
- Komponen client yang ikut di-prerender tidak boleh memanggil `new Date()` atau nilai acak saat render, pakai `useNow`. Bagian yang baru muncul setelah data dimuat di browser, seperti isi Riwayat, tidak terkena aturan ini.
- Sinyal realtime hanya berarti "ada yang berubah", tanpa isi data. Halaman lalu memuat ulang lewat `services.subscribe`.
- Tata letak struk baru diperiksa di layar, belum di printer struk asli.
