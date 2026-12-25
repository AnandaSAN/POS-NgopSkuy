"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Stepper } from "@/components/ui/stepper";
import {
  MAX_QUANTITY,
  setQuantity,
  type OrderDraft,
  type ResolvedLine,
} from "@/lib/cart";
import { formatPercent, formatRupiah } from "@/lib/format";
import type { Totals } from "@/lib/pricing";
import type { OrderType } from "@/types";

const orderTypes: { value: OrderType; label: string }[] = [
  { value: "takeaway", label: "Takeaway" },
  { value: "dine_in", label: "Dine-in" },
];

interface CartPanelProps {
  draft: OrderDraft;
  lines: ResolvedLine[];
  totals: Totals;
  taxPercent: number;
  update: (change: (draft: OrderDraft) => Partial<OrderDraft>) => void;
  onEditLine: (line: ResolvedLine) => void;
  onEditDiscount: () => void;
  onClear: () => void;
  onPay: () => void;
}

export function CartPanel({
  draft,
  lines,
  totals,
  taxPercent,
  update,
  onEditLine,
  onEditDiscount,
  onClear,
  onPay,
}: CartPanelProps) {
  const [tableError, setTableError] = useState(false);
  const tableRef = useRef<HTMLInputElement>(null);
  const isEmpty = lines.length === 0;
  const hasProblem = lines.some((line) => line.problem);

  function pay() {
    if (draft.type === "dine_in" && !draft.tableNumber.trim()) {
      setTableError(true);
      tableRef.current?.focus();
      return;
    }
    onPay();
  }

  return (
    <section
      aria-label="Keranjang"
      className="flex w-76 shrink-0 flex-col border-l border-line bg-surface lg:w-88 xl:w-96"
    >
      <div className="space-y-3 border-b border-line p-4">
        <div className="flex h-8 items-center justify-between">
          <h2 className="text-lg font-bold">Pesanan</h2>
          {!isEmpty && (
            <Button variant="ghost" className="-mr-2 px-2" onClick={onClear}>
              Kosongkan
            </Button>
          )}
        </div>
        <Segmented
          label="Jenis pesanan"
          value={draft.type}
          options={orderTypes}
          onChange={(type) => {
            setTableError(false);
            update(() => ({ type }));
          }}
        />
        {draft.type === "dine_in" ? (
          <Field
            ref={tableRef}
            label="Nomor meja"
            maxLength={10}
            autoComplete="off"
            value={draft.tableNumber}
            error={tableError ? "Isi nomor meja dulu" : undefined}
            onChange={(event) => {
              const tableNumber = event.target.value;
              setTableError(false);
              update(() => ({ tableNumber }));
            }}
          />
        ) : (
          <Field
            label="Nama pelanggan (opsional)"
            maxLength={40}
            autoComplete="off"
            value={draft.customerName}
            onChange={(event) => {
              const customerName = event.target.value;
              update(() => ({ customerName }));
            }}
          />
        )}
      </div>

      {isEmpty ? (
        <p className="flex flex-1 items-center justify-center p-6 text-center text-muted">
          Ketuk menu untuk menambahkannya ke pesanan
        </p>
      ) : (
        <ul className="flex-1 divide-y divide-line overflow-y-auto">
          {lines.map((line) => (
            <CartItem
              key={line.id}
              line={line}
              onEdit={() => onEditLine(line)}
              onQuantity={(quantity) =>
                update((d) => ({
                  lines: setQuantity(d.lines, line.id, quantity),
                }))
              }
            />
          ))}
        </ul>
      )}

      <div className="border-t border-line p-4">
        <dl className="space-y-1 text-sm">
          <SummaryRow label="Subtotal" value={formatRupiah(totals.subtotal)} />
          <div className="flex items-center justify-between">
            <dt>
              Diskon
              {draft.discount?.type === "percent" &&
                ` ${draft.discount.value}%`}
            </dt>
            <dd>
              <button
                type="button"
                disabled={isEmpty}
                onClick={onEditDiscount}
                aria-label={
                  draft.discount
                    ? `Ubah diskon, sekarang ${formatRupiah(totals.discountAmount)}`
                    : "Tambah diskon"
                }
                className="-mr-2 h-9 rounded-lg px-2 font-semibold text-brand tabular-nums hover:bg-brand-soft disabled:text-muted disabled:hover:bg-transparent"
              >
                {draft.discount
                  ? formatRupiah(-totals.discountAmount)
                  : "Tambah"}
              </button>
            </dd>
          </div>
          <SummaryRow
            label={`Pajak ${formatPercent(taxPercent)}`}
            value={formatRupiah(totals.taxAmount)}
          />
        </dl>
        {hasProblem && (
          <p className="mt-3 text-sm font-semibold text-danger">
            Hapus atau ubah item yang bermasalah dulu
          </p>
        )}
        <Button
          size="lg"
          className="mt-3 w-full justify-between"
          disabled={isEmpty || hasProblem}
          onClick={pay}
        >
          <span>Bayar</span>{" "}
          <span className="tabular-nums">{formatRupiah(totals.total)}</span>
        </Button>
      </div>
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function CartItem({
  line,
  onEdit,
  onQuantity,
}: {
  line: ResolvedLine;
  onEdit: () => void;
  onQuantity: (quantity: number) => void;
}) {
  const { product, modifiers, note, problem, quantity, total } = line;
  return (
    <li className="py-2 pr-2 pl-4">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Ubah ${product.name}`}
        className="block w-full rounded-lg py-1 pr-2 text-left"
      >
        <span className="block font-semibold">{product.name}</span>
        {modifiers.length > 0 && (
          <span className="block text-sm text-muted">
            {modifiers.map((m) => m.name).join(", ")}
          </span>
        )}
        {note && <span className="block text-sm italic">{note}</span>}
        {problem && (
          <span className="block text-sm font-semibold text-danger">
            {problem}
          </span>
        )}
      </button>
      <div className="-ml-3 flex items-center justify-between">
        <Stepper
          label={product.name}
          value={quantity}
          max={MAX_QUANTITY}
          removable
          onChange={onQuantity}
        />
        <span className="pr-2 font-semibold tabular-nums">
          {formatRupiah(total)}
        </span>
      </div>
    </li>
  );
}
