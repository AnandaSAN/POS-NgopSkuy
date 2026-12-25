"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { formatNumber, formatRupiah, parseDigits } from "@/lib/format";
import { calculateChange, suggestCash } from "@/lib/pricing";
import { OrderError, type NewOrder } from "@/services/contract";
import type { PaymentMethod } from "@/types";
import { SimulatedQr } from "./simulated-qr";

interface PaymentDialogProps {
  total: number;
  idempotencyKey: string;
  onPay: (payment: NewOrder["payment"]) => Promise<void>;
  onClose: () => void;
}

export function PaymentDialog({
  total,
  idempotencyKey,
  onPay,
  onClose,
}: PaymentDialogProps) {
  const [method, setMethod] = useState<PaymentMethod>("tunai");
  const [received, setReceived] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  // State baru terbaca setelah render, ref langsung menahan ketukan kedua.
  const isBusy = useRef(false);

  const cash = received === null ? null : calculateChange(total, received);

  async function pay(amount: number) {
    if (isBusy.current) return;
    isBusy.current = true;
    setIsPending(true);
    setError(null);
    try {
      await onPay({ method, received: amount });
    } catch (cause) {
      setError(
        cause instanceof OrderError
          ? cause.message
          : "Pesanan gagal disimpan. Coba lagi.",
      );
      isBusy.current = false;
      setIsPending(false);
    }
  }

  return (
    <Dialog open onClose={onClose} title="Pembayaran" closeOnBackdrop={!isPending}>
      <div className="space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="font-semibold">Total</span>
          <span className="text-4xl font-extrabold tracking-tight tabular-nums">
            {formatRupiah(total)}
          </span>
        </div>
        <Segmented
          label="Metode bayar"
          value={method}
          options={[
            { value: "tunai", label: "Tunai" },
            { value: "qris", label: "QRIS" },
          ]}
          onChange={(next) => {
            setMethod(next);
            setError(null);
          }}
        />

        {error && (
          <p
            role="alert"
            className="rounded-control bg-danger-soft px-4 py-3 text-sm font-semibold text-danger"
          >
            {error}
          </p>
        )}

        {method === "tunai" ? (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (cash?.ok && received !== null) pay(received);
            }}
          >
            <Button
              size="lg"
              className="w-full"
              disabled={isPending}
              onClick={() => pay(total)}
            >
              Uang pas
            </Button>
            <div className="border-t border-line pt-4">
              <Field
                label="Atau isi uang yang diterima"
                prefix="Rp"
                inputMode="numeric"
                autoComplete="off"
                value={received === null ? "" : formatNumber(received)}
                error={
                  cash && !cash.ok
                    ? `Kurang ${formatRupiah(cash.shortage)}`
                    : undefined
                }
                onChange={(event) => setReceived(parseDigits(event.target.value))}
              />
              <div className="mt-3 flex flex-wrap gap-2">
                {suggestCash(total).map((amount) => (
                  <Button
                    key={amount}
                    variant="secondary"
                    className="flex-1 tabular-nums"
                    aria-pressed={received === amount}
                    onClick={() => setReceived(amount)}
                  >
                    {formatRupiah(amount)}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <p aria-live="polite">
                <span className="block text-sm text-muted">Kembalian</span>
                <span className="text-2xl font-bold tabular-nums">
                  {cash?.ok ? formatRupiah(cash.change) : "-"}
                </span>
              </p>
              <Button
                type="submit"
                size="lg"
                className="text-base"
                disabled={!cash?.ok || isPending}
              >
                Terima pembayaran
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col items-center gap-4 text-center">
            <SimulatedQr seed={idempotencyKey} />
            <p className="text-sm text-muted">
              Kode ini hanya simulasi dan tidak bisa dipindai.
            </p>
            <Button
              size="lg"
              className="w-full"
              disabled={isPending}
              onClick={() => pay(total)}
            >
              Pembayaran sudah masuk
            </Button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
