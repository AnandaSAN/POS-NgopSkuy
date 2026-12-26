import Image from "next/image";
import { LogoMark } from "@/components/shell/logo";
import { cn } from "@/lib/cn";

/**
 * Mengisi penuh elemen induknya, yang harus berposisi relative.
 * Alt dikosongkan karena nama produk selalu tertulis di sebelahnya.
 */
export function ProductPhoto({
  src,
  className,
}: {
  src: string | null;
  className?: string;
}) {
  if (!src) {
    return (
      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center bg-brand-soft text-brand",
          className,
        )}
      >
        <LogoMark className="size-9 opacity-50" />
      </span>
    );
  }
  return (
    // Foto contoh sudah kecil (WebP 800×500), jadi tidak perlu dioptimalkan oleh Next.js.
    <Image
      src={src}
      alt=""
      fill
      unoptimized
      loading="eager"
      className={cn("object-cover", className)}
    />
  );
}
