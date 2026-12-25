/** Isi sementara. Hapus setelah semua halaman tahap 1-3 selesai. */
export function UpcomingPage({
  title,
  stage,
  children,
}: {
  title: string;
  stage: number;
  children: React.ReactNode;
}) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-2 max-w-prose text-muted">{children}</p>
      <p className="mt-4 text-sm font-semibold">Dibuat di tahap {stage}</p>
    </div>
  );
}
