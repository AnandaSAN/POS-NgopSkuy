"use client";

import Link from "next/link";
import { Loading, LoadError } from "@/components/ui/load-state";
import { services } from "@/services";
import { useService } from "@/services/use-service";

/**
 * Pembatas tampilan saja. Hak akses sebenarnya diperiksa di server
 * (src/proxy.ts) dan database.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { status, data: profile, retry } = useService(services.getProfile);

  if (status === "loading") {
    return <Loading className="p-6" />;
  }
  if (status === "error" && !profile) {
    return <LoadError subject="Akun" onRetry={retry} className="m-6" />;
  }
  if (profile?.role !== "admin") {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold">Halaman ini khusus admin</h1>
        <p className="mt-2 text-muted">
          Akun kasir tidak punya akses ke sini.
        </p>
        <Link
          href="/kasir"
          className="mt-4 inline-block font-semibold text-brand underline underline-offset-4"
        >
          Kembali ke Kasir
        </Link>
      </div>
    );
  }
  return children;
}
