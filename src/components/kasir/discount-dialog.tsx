"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { formatNumber, formatRupiah, parseDigits } from "@/lib/format";
import { discountAmount } from "@/lib/pricing";
import type { Discount } from "@/types";

interface DiscountDialogProps {
  discount: Discount | null;
  subtotal: number;
  onSave: (discount: Discount | null) => void;
  onClose: () => void;
}

export function DiscountDialog({
  discount,
  subtotal,
  onSave,
  onClose,
}: DiscountDialogProps) {
  const [type, setType] = useState<Discount["type"]>(
    discount?.type ?? "percent",
  );
  const [value, setValue] = useState<number | null>(discount?.value ?? null);

  const limit = type === "percent" ? 100 : subtotal;
  const error =
    value !== null && value > limit
      ? type === "percent"
        ? "Maksimal 100%"
        : `Maksimal sebesar subtotal, ${formatRupiah(subtotal)}`
      : undefined;
  const preview =
    type === "percent" && value
      ? `Potongan ${formatRupiah(discountAmount(subtotal, { type, value }))}`
      : undefined;

  return (
    <Dialog open onClose={onClose} title="Diskon">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!error) onSave(value ? { type, value } : null);
        }}
      >
        <Segmented
          label="Jenis diskon"
          value={type}
          options={[
            { value: "percent", label: "Persen" },
            { value: "amount", label: "Rupiah" },
          ]}
          onChange={(next) => {
            setType(next);
            setValue(null);
          }}
        />
        <Field
          label={type === "percent" ? "Besar diskon (%)" : "Besar diskon"}
          prefix={type === "amount" ? "Rp" : undefined}
          inputMode="numeric"
          autoComplete="off"
          value={value === null ? "" : formatNumber(value)}
          error={error}
          hint={preview}
          onChange={(event) => setValue(parseDigits(event.target.value))}
        />
        <div className="flex justify-end gap-3">
          {discount && (
            <Button variant="ghost" onClick={() => onSave(null)}>
              Hapus diskon
            </Button>
          )}
          <Button type="submit" disabled={!value || !!error}>
            Simpan
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
