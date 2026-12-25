"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef } from "react";
import { Button } from "./button";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Matikan jika isinya tidak boleh hilang karena salah ketuk. */
  closeOnBackdrop?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  closeOnBackdrop = true,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Ditutup lewat cleanup agar fokus kembali ke tombol pembuka,
  // termasuk saat komponen ini dilepas selagi terbuka.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={(event) => {
        // Event "close" datang belakangan, abaikan jika sudah dibuka lagi.
        if (!event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        // Klik yang mengenai elemen dialog sendiri berarti klik di latar.
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-panel bg-surface text-ink"
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-4rem)] flex-col">
          <header className="flex items-center justify-between gap-4 border-b border-line py-3 pr-3 pl-5">
            <h2 id={titleId} className="text-lg font-bold">
              {title}
            </h2>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Tutup"
              onClick={onClose}
            >
              <X aria-hidden className="size-5" />
            </Button>
          </header>
          <div className="overflow-y-auto p-5">{children}</div>
          {footer && (
            <footer className="flex justify-end gap-3 border-t border-line px-5 py-4">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
