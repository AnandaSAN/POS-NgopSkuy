"use client";

import { useState } from "react";
import { ReceiptDialog } from "@/components/receipt/receipt-dialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Loading, LoadError } from "@/components/ui/load-state";
import { useToast } from "@/components/ui/toast";
import { resolveLines, saveLine, type CartLine } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import { createId } from "@/lib/id";
import { defaultSelection, groupsFor, toModifierIds } from "@/lib/modifiers";
import { calculateTotals } from "@/lib/pricing";
import { services } from "@/services";
import type { NewOrder } from "@/services/contract";
import { useService } from "@/services/use-service";
import type { Catalog, Order, Product, Settings } from "@/types";
import { CartPanel } from "./cart-panel";
import { DiscountDialog } from "./discount-dialog";
import { useDraft } from "./draft-context";
import { MenuPanel } from "./menu-panel";
import { PaymentDialog } from "./payment-dialog";
import { VariantDialog } from "./variant-dialog";

export function KasirScreen() {
  const catalog = useService(services.getCatalog);
  const settings = useService(services.getSettings);

  const hasFailed = catalog.status === "error" || settings.status === "error";
  const hasData = catalog.data !== null && settings.data !== null;

  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">Kasir</h1>
      {hasFailed && (
        <LoadError
          subject="Menu"
          isStale={hasData}
          onRetry={() => {
            catalog.retry();
            settings.retry();
          }}
          className="mx-4 mt-4"
        />
      )}
      {!hasFailed && !hasData && (
        <Loading className="p-6">Memuat menu...</Loading>
      )}
      {catalog.data && settings.data && (
        <div className="min-h-0 flex-1">
          <Workspace catalog={catalog.data} settings={settings.data} />
        </div>
      )}
    </div>
  );
}

type OpenDialog =
  | { name: "variant"; product: Product; line: CartLine; isNew: boolean }
  | { name: "discount" }
  | { name: "clear" }
  | { name: "payment" }
  | { name: "receipt"; order: Order };

function Workspace({
  catalog,
  settings,
}: {
  catalog: Catalog;
  settings: Settings;
}) {
  const { draft, update, reset } = useDraft();
  const toast = useToast();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const close = () => setDialog(null);

  const lines = resolveLines(draft.lines, catalog);
  const totals = calculateTotals(lines, draft.discount, settings.taxPercent);
  const quantities = new Map<string, number>();
  for (const { productId, quantity } of lines) {
    quantities.set(productId, (quantities.get(productId) ?? 0) + quantity);
  }

  function pickProduct(product: Product) {
    const groups = groupsFor(product, catalog);
    const line: CartLine = {
      id: createId(),
      productId: product.id,
      modifierIds: toModifierIds(groups, defaultSelection(groups)),
      quantity: 1,
      note: "",
    };
    // Menu tanpa varian langsung masuk, catatan bisa ditambah dari keranjang.
    if (groups.length === 0) {
      update((d) => ({ lines: saveLine(d.lines, line) }));
    } else {
      setDialog({ name: "variant", product, line, isNew: true });
    }
  }

  async function toggleSoldOut(product: Product) {
    try {
      await services.setSoldOut(product.id, !product.isSoldOut);
    } catch {
      toast(`${product.name} gagal diubah. Coba lagi.`, "error");
    }
  }

  async function pay(payment: NewOrder["payment"]) {
    const order = await services.createOrder({
      idempotencyKey: draft.idempotencyKey,
      type: draft.type,
      tableNumber: draft.tableNumber,
      customerName: draft.customerName,
      items: lines.map(({ productId, modifierIds, quantity, note }) => ({
        productId,
        modifierIds,
        quantity,
        note,
      })),
      discount: draft.discount,
      expectedTotal: totals.total,
      payment,
    });
    reset();
    setDialog({ name: "receipt", order });
  }

  return (
    <div className="flex h-full">
      <MenuPanel
        catalog={catalog}
        quantities={quantities}
        onPick={pickProduct}
        onToggleSoldOut={toggleSoldOut}
      />
      <CartPanel
        draft={draft}
        lines={lines}
        totals={totals}
        taxPercent={settings.taxPercent}
        update={update}
        onEditLine={(line) =>
          setDialog({
            name: "variant",
            product: line.product,
            line: {
              id: line.id,
              productId: line.productId,
              modifierIds: line.modifierIds,
              quantity: line.quantity,
              note: line.note,
            },
            isNew: false,
          })
        }
        onEditDiscount={() => setDialog({ name: "discount" })}
        onClear={() => setDialog({ name: "clear" })}
        onPay={() => setDialog({ name: "payment" })}
      />

      {dialog?.name === "variant" && (
        <VariantDialog
          // Harga bisa diubah admin selagi dialog ini terbuka.
          product={
            catalog.products.find((p) => p.id === dialog.product.id) ??
            dialog.product
          }
          catalog={catalog}
          line={dialog.line}
          onClose={close}
          onSave={(line) => {
            update((d) => ({ lines: saveLine(d.lines, line) }));
            close();
          }}
          onRemove={
            dialog.isNew
              ? undefined
              : () => {
                  update((d) => ({
                    lines: d.lines.filter((l) => l.id !== dialog.line.id),
                  }));
                  close();
                }
          }
        />
      )}
      {dialog?.name === "discount" && (
        <DiscountDialog
          discount={draft.discount}
          subtotal={totals.subtotal}
          onClose={close}
          onSave={(discount) => {
            update(() => ({ discount }));
            close();
          }}
        />
      )}
      {dialog?.name === "clear" && (
        <Dialog
          open
          onClose={close}
          title="Kosongkan pesanan?"
          footer={
            <>
              <Button variant="ghost" onClick={close}>
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  reset();
                  close();
                }}
              >
                Kosongkan
              </Button>
            </>
          }
        >
          Semua item, diskon, dan data pelanggan di pesanan ini akan dihapus.
        </Dialog>
      )}
      {dialog?.name === "payment" && (
        <PaymentDialog
          total={totals.total}
          idempotencyKey={draft.idempotencyKey}
          onPay={pay}
          onClose={close}
        />
      )}
      {dialog?.name === "receipt" && (
        <ReceiptDialog
          order={dialog.order}
          settings={settings}
          title={`Pesanan ${dialog.order.number} lunas`}
          closeLabel="Pesanan baru"
          onClose={close}
        >
          {dialog.order.payment.method === "tunai" && (
            <p className="mb-5 flex items-baseline justify-between gap-4">
              <span className="font-semibold">Kembalian</span>
              <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                {formatRupiah(dialog.order.payment.change)}
              </span>
            </p>
          )}
        </ReceiptDialog>
      )}
    </div>
  );
}
