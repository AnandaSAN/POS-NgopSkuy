import { cn } from "@/lib/cn";
import { Button } from "./button";

export function Loading({
  children = "Memuat...",
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <p role="status" className={cn("text-muted", className)}>
      {children}
    </p>
  );
}

/** Pesan kesalahan di dalam form atau halaman. */
export function Alert({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-control bg-danger-soft px-4 py-3 text-sm font-semibold text-danger",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Pemuatan gagal. Tampilkan bersama data lama jika masih ada. */
export function LoadError({
  subject,
  isStale = false,
  onRetry,
  className,
}: {
  /** Yang gagal dimuat, misalnya "Menu". */
  subject: string;
  isStale?: boolean;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <Alert
      className={cn("flex items-center justify-between gap-4 py-2", className)}
    >
      <p>
        {isStale
          ? `${subject} gagal diperbarui. Yang tampil mungkin sudah lama.`
          : `${subject} gagal dimuat. Periksa koneksi lalu coba lagi.`}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        Coba lagi
      </Button>
    </Alert>
  );
}
