"use client";

import { Printer } from "lucide-react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Order, Settings } from "@/types";
import { Receipt } from "./receipt";

interface ReceiptDialogProps {
  order: Order;
  settings: Settings;
  title: string;
  closeLabel: string;
  onClose: () => void;
  /** Keterangan di atas struk, tidak ikut tercetak. */
  children?: React.ReactNode;
}

export function ReceiptDialog({
  order,
  settings,
  title,
  closeLabel,
  onClose,
  children,
}: ReceiptDialogProps) {
  return (
    <>
      <Dialog
        open
        onClose={onClose}
        title={title}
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
        {children}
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
