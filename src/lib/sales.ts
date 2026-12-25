import type { Order, PaymentMethod } from "@/types";
import { toDayKey, toHourKey } from "./format";
import { selectHistory, type DayRange } from "./orders";

const DAY_MS = 86_400_000;
/** Rentang yang lebih panjang dari ini dikelompokkan per bulan. */
const MAX_DAILY_DAYS = 62;
const TOP_PRODUCTS = 10;

export interface SalesPeriod {
  /** "YYYY-MM-DDTHH" per jam, "YYYY-MM-DD" per hari, "YYYY-MM" per bulan. */
  key: string;
  revenue: number;
  count: number;
}

export interface SalesSummary {
  /** Omzet = subtotal - diskon, tanpa pajak. */
  revenue: number;
  count: number;
  /**
   * Rentang sama panjang tepat sebelumnya, sampai jam yang sama jika rentang
   * ini masih berjalan. Null jika toko belum punya data sejauh itu.
   */
  previous: { revenue: number; count: number } | null;
  /** Berurutan dari yang terlama. Periode tanpa transaksi bernilai nol. */
  periods: SalesPeriod[];
  /** Paling banyak terjual di atas, menurut nama saat dijual. */
  topProducts: { name: string; quantity: number }[];
  payments: { method: PaymentMethod; revenue: number; count: number }[];
}

export function addDays(day: string, amount: number): string {
  return new Date(Date.parse(day) + amount * DAY_MS).toISOString().slice(0, 10);
}

function dailyKeys(range: DayRange): string[] {
  return Array.from({ length: countDays(range) }, (_, i) =>
    addDays(range.from, i),
  );
}

function hourlyKeys(first: string, last: string): string[] {
  const [day, start] = first.split("T");
  const length = Number(last.slice(-2)) - Number(start) + 1;
  return Array.from(
    { length },
    (_, i) => `${day}T${String(Number(start) + i).padStart(2, "0")}`,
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

export function countDays({ from, to }: DayRange): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;
}

function summarizePrevious(all: Order[], range: DayRange, now: string) {
  const days = countDays(range);
  const previous = {
    from: addDays(range.from, -days),
    to: addDays(range.from, -1),
  };
  const hasFullHistory = all.some(
    (order) => toDayKey(order.createdAt) <= previous.from,
  );
  if (!hasFullHistory) return null;
  const cutoff = Date.parse(now) - days * DAY_MS;
  return total(
    selectHistory(all, previous).filter(
      (order) => Date.parse(order.createdAt) <= cutoff,
    ),
  );
}

/** Perubahan dalam persen bulat, null jika pembandingnya nol. */
export function changePercent(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** Kedua tanggal harus sah dan berurutan. */
export function summarizeSales(
  all: Order[],
  range: DayRange,
  now: string,
): SalesSummary {
  const orders = selectHistory(all, range);
  const days = countDays(range);
  const isHourly = days === 1;
  const isDaily = days <= MAX_DAILY_DAYS;
  const keyOf = ({ createdAt }: Order) =>
    isHourly
      ? toHourKey(createdAt)
      : toDayKey(createdAt).slice(0, isDaily ? 10 : 7);

  let keys: string[] = [];
  if (isDaily && !isHourly) {
    keys = dailyKeys(range);
  } else if (orders.length > 0) {
    // Cukup dari transaksi pertama sampai terakhir, terbaru di atas.
    const first = keyOf(orders[orders.length - 1]);
    const last = keyOf(orders[0]);
    keys = isHourly ? hourlyKeys(first, last) : monthlyKeys(first, last);
  }
  const byPeriod = new Map<string, Order[]>(keys.map((key) => [key, []]));
  for (const order of orders) byPeriod.get(keyOf(order))?.push(order);

  const quantities = new Map<string, number>();
  for (const { name, quantity } of orders.flatMap((o) => o.items)) {
    quantities.set(name, (quantities.get(name) ?? 0) + quantity);
  }

  return {
    ...total(orders),
    previous: summarizePrevious(all, range, now),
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
