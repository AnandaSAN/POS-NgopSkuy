import { resolveLines } from "@/lib/cart";
import { toDayKey } from "@/lib/format";
import { calculateChange, calculateTotals } from "@/lib/pricing";
import { OrderError, type NewOrder } from "@/services/contract";
import type { Catalog, Order, Settings } from "@/types";

interface Context {
  createId: () => string;
  number: string;
  cashierId: string;
  now: string;
}

/** Nomor urut harian: 001, 002, dan mulai lagi besok (WIB). */
export function nextOrderNumber(orders: Order[], now: string): string {
  const today = toDayKey(now);
  const last = orders
    .filter((order) => toDayKey(order.createdAt) === today)
    .reduce((max, order) => Math.max(max, Number(order.number)), 0);
  return String(last + 1).padStart(3, "0");
}

/**
 * Memeriksa dan menghitung ulang pesanan dari menu terbaru.
 * Aturan yang dipakai aplikasi ada di fungsi database create_order.
 */
export function buildOrder(
  input: NewOrder,
  catalog: Catalog,
  settings: Settings,
  { createId, number, cashierId, now }: Context,
): Order {
  if (input.items.length === 0) throw new OrderError("Keranjang masih kosong.");
  const tableNumber = input.tableNumber.trim();
  if (input.type === "dine_in" && !tableNumber) {
    throw new OrderError("Isi nomor meja dulu.");
  }
  if (
    input.items.some((i) => !Number.isInteger(i.quantity) || i.quantity < 1)
  ) {
    throw new OrderError("Jumlah item tidak sah.");
  }

  const lines = resolveLines(
    input.items.map((item) => ({ ...item, id: createId() })),
    catalog,
  );
  if (lines.length !== input.items.length) {
    throw new OrderError("Ada menu yang sudah dihapus. Periksa keranjang.");
  }
  const blocked = lines.find((line) => line.problem);
  if (blocked) {
    throw new OrderError(`${blocked.product.name}: ${blocked.problem}.`);
  }

  const totals = calculateTotals(lines, input.discount, settings.taxPercent);
  if (totals.total !== input.expectedTotal) {
    throw new OrderError("Harga baru saja berubah. Periksa total lagi.");
  }

  const isCash = input.payment.method === "tunai";
  const received = isCash ? input.payment.received : totals.total;
  const cash = calculateChange(totals.total, received);
  if (!cash.ok) throw new OrderError("Uang yang diterima kurang.");

  return {
    id: createId(),
    idempotencyKey: input.idempotencyKey,
    number,
    type: input.type,
    tableNumber: input.type === "dine_in" ? tableNumber : null,
    customerName:
      input.type === "takeaway" ? input.customerName.trim() || null : null,
    status: "baru",
    statusChangedAt: now,
    items: lines.map((line) => ({
      id: line.id,
      name: line.product.name,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      note: line.note,
      modifiers: line.modifiers.map(({ name, priceDelta }) => ({
        name,
        priceDelta,
      })),
    })),
    ...totals,
    discount: totals.discountAmount > 0 ? input.discount : null,
    taxPercent: settings.taxPercent,
    payment: {
      method: input.payment.method,
      received,
      change: cash.change,
      paidAt: now,
    },
    cashierId,
    createdAt: now,
  };
}
