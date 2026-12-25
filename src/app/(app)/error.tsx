"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** Navigasi dan keranjang tetap ada karena berada di luar batas ini. */
export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="p-6">
      <h1 className="text-2xl font-bold">Halaman ini bermasalah</h1>
      <p className="mt-2 mb-4 text-muted">
        Pesanan di keranjang masih tersimpan. Coba buka lagi halaman ini.
      </p>
      <Button onClick={() => retry()}>Coba lagi</Button>
    </div>
  );
}
