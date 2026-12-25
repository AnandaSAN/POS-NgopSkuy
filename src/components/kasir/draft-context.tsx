"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { emptyDraft, type OrderDraft } from "@/lib/cart";
import { createId } from "@/lib/id";

interface DraftContextValue {
  draft: OrderDraft;
  update: (change: (draft: OrderDraft) => Partial<OrderDraft>) => void;
  reset: () => void;
}

const DraftContext = createContext<DraftContextValue | null>(null);

export function useDraft() {
  const value = useContext(DraftContext);
  if (!value) throw new Error("useDraft harus dipakai di dalam DraftProvider");
  return value;
}

/** Dipasang di atas semua halaman agar keranjang tidak hilang saat pindah. */
export function DraftProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState(emptyDraft);

  const update = useCallback<DraftContextValue["update"]>((change) => {
    const idempotencyKey = createId();
    setDraft((current) => {
      const next = { ...current, ...change(current), idempotencyKey };
      // Diskon tidak boleh terbawa ke pesanan pelanggan berikutnya.
      return next.lines.length === 0 ? { ...next, discount: null } : next;
    });
  }, []);
  const reset = useCallback(() => setDraft(emptyDraft), []);

  const value = useMemo(
    () => ({ draft, update, reset }),
    [draft, update, reset],
  );
  return <DraftContext value={value}>{children}</DraftContext>;
}
