import Link from "next/link";

export default function NotFound() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-muted">Alamatnya salah atau sudah dipindah.</p>
      <Link
        href="/kasir"
        className="mt-4 inline-block font-semibold text-brand underline underline-offset-4"
      >
        Kembali ke Kasir
      </Link>
    </main>
  );
}
