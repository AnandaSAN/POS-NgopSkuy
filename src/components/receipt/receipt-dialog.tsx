"use client";

import { Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatRupiah } from "@/lib/format";
import type { Order, Settings } from "@/types";
import { Receipt } from "./receipt";

interface ReceiptDialogProps {
  order: Order;
  settings: Settings;
  closeLabel: string;
  onClose: () => void;
}

export function ReceiptDialog({
  order,
  settings,
  closeLabel,
  onClose,
}: ReceiptDialogProps) {
  const { method, change } = order.payment;
  return (
    <>
      <Dialog
        open
        onClose={onClose}
        title={`Pesanan ${order.number} lunas`}
        closeOnBackdrop={false}
        footer={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer aria-hidden className="size-4.5" />
              Cetak struk
            </Button>
            <Button onClick={onClose}>{closeLabel}</Button>
          </>
        }
      >
        {method === "tunai" && (
          <p className="mb-5 flex items-baseline justify-between gap-4">
            <span className="font-semibold">Kembalian</span>
            <span className="text-4xl font-extrabold tracking-tight tabular-nums">
              {formatRupiah(change)}
            </span>
          </p>
        )}
        <div className="rounded-control border border-line p-4">
          <Receipt order={order} settings={settings} />
        </div>
      </Dialog>
      {/* Salinan khusus cetak, di luar dialog agar tidak terpotong layar. */}
      {createPortal(
        <div className="print-root hidden print:block">
          <Receipt order={order} settings={settings} />
        </div>,
        document.body,
      )}
    </>
  );
}
