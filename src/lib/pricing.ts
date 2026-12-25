import type { Discount } from "@/types";

export interface PricedItem {
  unitPrice: number;
  quantity: number;
  modifiers: { priceDelta: number }[];
}

export interface Totals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

export type CashResult =
  | { ok: true; change: number }
  | { ok: false; shortage: number };

/**
 * Persentase dari jumlah rupiah, dibulatkan ke rupiah terdekat.
 * Dihitung dengan bilangan bulat (dua angka desimal) agar 0,5 rupiah
 * tidak salah bulat karena pecahan biner.
 */
export function percentOf(amount: number, percent: number): number {
  return Math.round((amount * Math.round(percent * 100)) / 10_000);
}

/** (harga dasar + tambahan) x jumlah */
export function itemTotal(item: PricedItem): number {
  const extras = item.modifiers.reduce((sum, m) => sum + m.priceDelta, 0);
  return (item.unitPrice + extras) * item.quantity;
}

/** Diskon selalu berada di antara 0 dan subtotal. */
export function discountAmount(
  subtotal: number,
  discount: Discount | null,
): number {
  if (!discount) return 0;
  const raw =
    discount.type === "percent"
      ? percentOf(subtotal, discount.value)
      : Math.round(discount.value);
  return Math.min(Math.max(raw, 0), subtotal);
}

export function calculateTotals(
  items: PricedItem[],
  discount: Discount | null,
  taxPercent: number,
): Totals {
  const subtotal = items.reduce((sum, item) => sum + itemTotal(item), 0);
  const cut = discountAmount(subtotal, discount);
  const taxAmount = percentOf(subtotal - cut, taxPercent);
  return {
    subtotal,
    discountAmount: cut,
    taxAmount,
    total: subtotal - cut + taxAmount,
  };
}

export function calculateChange(total: number, received: number): CashResult {
  return received >= total
    ? { ok: true, change: received - total }
    : { ok: false, shortage: total - received };
}

/** Pecahan yang biasa diserahkan pelanggan untuk total ini. */
export function suggestCash(total: number): number[] {
  const steps = [10_000, 50_000, 100_000];
  const rounded = steps.map((step) => Math.ceil(total / step) * step);
  return [...new Set(rounded)].filter((amount) => amount > total);
}
