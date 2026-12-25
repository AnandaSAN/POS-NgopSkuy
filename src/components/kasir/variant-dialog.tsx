"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Stepper } from "@/components/ui/stepper";
import { MAX_QUANTITY, type CartLine } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import {
  groupsFor,
  toggleModifier,
  toModifierIds,
  toSelection,
  validateSelection,
} from "@/lib/modifiers";
import { itemTotal } from "@/lib/pricing";
import type { Catalog, ModifierGroup, Product } from "@/types";

interface VariantDialogProps {
  product: Product;
  catalog: Catalog;
  line: CartLine;
  onSave: (line: CartLine) => void;
  /** Hanya ada saat mengubah item yang sudah di keranjang. */
  onRemove?: () => void;
  onClose: () => void;
}

export function VariantDialog({
  product,
  catalog,
  line,
  onSave,
  onRemove,
  onClose,
}: VariantDialogProps) {
  const groups = groupsFor(product, catalog);
  const [selection, setSelection] = useState(() =>
    toSelection(groups, line.modifierIds),
  );
  const [quantity, setQuantity] = useState(line.quantity);
  const [note, setNote] = useState(line.note);

  const errors = validateSelection(groups, selection);
  const isValid = Object.keys(errors).length === 0;
  const modifierIds = toModifierIds(groups, selection);
  const total = itemTotal({
    unitPrice: product.price,
    quantity,
    modifiers: groups
      .flatMap((g) => g.modifiers)
      .filter((m) => modifierIds.includes(m.id)),
  });

  return (
    <Dialog
      open
      onClose={onClose}
      title={product.name}
      footer={
        <div className="flex flex-1 items-center gap-3">
          <Stepper
            label={product.name}
            value={quantity}
            max={MAX_QUANTITY}
            onChange={setQuantity}
          />
          {onRemove && (
            <Button
              variant="ghost"
              className="text-danger hover:bg-danger-soft"
              onClick={onRemove}
            >
              Hapus
            </Button>
          )}
          <Button
            size="lg"
            className="ml-auto text-base"
            disabled={!isValid}
            onClick={() =>
              onSave({ ...line, modifierIds, quantity, note: note.trim() })
            }
          >
            {onRemove ? "Simpan" : "Tambah"}{" "}
            <span className="tabular-nums">{formatRupiah(total)}</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {groups.map((group) => (
          <GroupOptions
            key={group.id}
            group={group}
            chosen={selection[group.id] ?? []}
            error={errors[group.id]}
            onToggle={(modifierId) =>
              setSelection((current) => ({
                ...current,
                [group.id]: toggleModifier(
                  group,
                  current[group.id] ?? [],
                  modifierId,
                ),
              }))
            }
          />
        ))}
        <Field
          label="Catatan untuk barista"
          placeholder="Misalnya: es sedikit"
          maxLength={100}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
    </Dialog>
  );
}

function GroupOptions({
  group,
  chosen,
  error,
  onToggle,
}: {
  group: ModifierGroup;
  chosen: string[];
  error?: string;
  onToggle: (modifierId: string) => void;
}) {
  const isRadio = group.isRequired && group.maxSelect === 1;
  const isFull = group.maxSelect > 1 && chosen.length >= group.maxSelect;
  const rule = [
    group.isRequired ? null : "opsional",
    group.maxSelect > 1 ? `maksimal ${group.maxSelect}` : null,
  ].filter(Boolean);

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">
        {group.name}
        {rule.length > 0 && (
          <span className="font-normal text-muted"> ({rule.join(", ")})</span>
        )}
      </legend>
      <div className="flex flex-wrap gap-2">
        {group.modifiers.map((modifier) => {
          const isChosen = chosen.includes(modifier.id);
          return (
            <label
              key={modifier.id}
              className="flex h-12 cursor-pointer items-center gap-2 rounded-control border border-line-strong px-3.5 text-sm font-semibold has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-dark has-disabled:cursor-not-allowed has-disabled:border-line has-disabled:text-muted has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input
                type={isRadio ? "radio" : "checkbox"}
                name={group.id}
                className="sr-only"
                checked={isChosen}
                disabled={isFull && !isChosen}
                onChange={() => onToggle(modifier.id)}
              />
              {isChosen && <Check aria-hidden className="size-4" />}
              {modifier.name}
              {modifier.priceDelta > 0 && (
                <span className="font-normal tabular-nums">
                  +{formatRupiah(modifier.priceDelta)}
                </span>
              )}
            </label>
          );
        })}
      </div>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
