import type { Order, PaymentMethod } from "@/types";
import { toDayKey } from "./format";
import { selectHistory, type DayRange } from "./orders";

const DAY_MS = 86_400_000;
/** Rentang yang lebih panjang dari ini dikelompokkan per bulan. */
const MAX_DAILY_DAYS = 62;
const TOP_PRODUCTS = 10;

export interface SalesPeriod {
  /** "YYYY-MM-DD" untuk harian, "YYYY-MM" untuk bulanan. */
  key: string;
  revenue: number;
  count: number;
}

export interface SalesSummary {
  /** Omzet = subtotal - diskon, tanpa pajak. */
  revenue: number;
  count: number;
  /** Berurutan dari yang terlama. Periode tanpa transaksi bernilai nol. */
  periods: SalesPeriod[];
  /** Paling banyak terjual di atas, menurut nama saat dijual. */
  topProducts: { name: string; quantity: number }[];
  payments: { method: PaymentMethod; revenue: number; count: number }[];
}

export function addDays(day: string, amount: number): string {
  return new Date(Date.parse(day) + amount * DAY_MS).toISOString().slice(0, 10);
}

function dailyKeys({ from, to }: DayRange): string[] {
  const length = Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;
  return Array.from({ length: Math.max(length, 0) }, (_, i) =>
    addDays(from, i),
  );
}

function monthlyKeys(first: string, last: string): string[] {
  const keys: string[] = [];
  let [year, month] = first.split("-").map(Number);
  for (;;) {
    const key = `${year}-${String(month).padStart(2, "0")}`;
    if (key > last) return keys;
    keys.push(key);
    month = (month % 12) + 1;
    if (month === 1) year++;
  }
}

function total(orders: Order[]) {
  return {
    revenue: orders.reduce((sum, o) => sum + o.subtotal - o.discountAmount, 0),
    count: orders.length,
  };
}

/** Kedua tanggal harus sah dan berurutan. */
export function summarizeSales(all: Order[], range: DayRange): SalesSummary {
  const orders = selectHistory(all, range);
  const isDaily =
    Date.parse(range.to) - Date.parse(range.from) < MAX_DAILY_DAYS * DAY_MS;
  const keyOf = (order: Order) =>
    toDayKey(order.createdAt).slice(0, isDaily ? 10 : 7);

  // Bulanan cukup dari transaksi pertama sampai terakhir, terbaru di atas.
  const keys = isDaily
    ? dailyKeys(range)
    : orders.length > 0
      ? monthlyKeys(keyOf(orders[orders.length - 1]), keyOf(orders[0]))
      : [];
  const byPeriod = new Map<string, Order[]>(keys.map((key) => [key, []]));
  for (const order of orders) byPeriod.get(keyOf(order))?.push(order);

  const quantities = new Map<string, number>();
  for (const { name, quantity } of orders.flatMap((o) => o.items)) {
    quantities.set(name, (quantities.get(name) ?? 0) + quantity);
  }

  return {
    ...total(orders),
    periods: [...byPeriod].map(([key, list]) => ({ key, ...total(list) })),
    topProducts: [...quantities]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name))
      .slice(0, TOP_PRODUCTS),
    payments: (["tunai", "qris"] as const).map((method) => ({
      method,
      ...total(orders.filter((o) => o.payment.method === method)),
    })),
  };
}

/** Angka bulat untuk sumbu grafik, dari 0 sampai minimal sebesar `max`. */
export function axisTicks(max: number): number[] {
  if (max <= 0) return [0];
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => s >= rough)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}
