import type { Order, OrderStatus } from "@/types";
import { toDayKey } from "./format";

/** Rentang tanggal WIB "YYYY-MM-DD", kedua ujung ikut dihitung. */
export interface DayRange {
  from: string;
  to: string;
}

export function customerLabel(order: Order): string {
  if (order.type === "dine_in") return `Dine-in, meja ${order.tableNumber}`;
  return order.customerName ? `Takeaway, ${order.customerName}` : "Takeaway";
}

/**
 * Isi layar antrean: semua pesanan yang belum selesai, termasuk dari hari
 * sebelumnya, ditambah yang selesai hari ini.
 */
export function selectQueue(
  orders: Order[],
  today: string,
): Record<OrderStatus, Order[]> {
  const oldestFirst = (status: OrderStatus) =>
    orders
      .filter((order) => order.status === status)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return {
    baru: oldestFirst("baru"),
    diproses: oldestFirst("diproses"),
    selesai: orders
      .filter(
        (order) =>
          order.status === "selesai" &&
          toDayKey(order.statusChangedAt) === today,
      )
      .sort((a, b) => b.statusChangedAt.localeCompare(a.statusChangedAt)),
  };
}

/** Transaksi dalam rentang tanggal, terbaru di atas. */
export function selectHistory(orders: Order[], range: DayRange): Order[] {
  return orders
    .filter((order) => {
      const day = toDayKey(order.createdAt);
      return day >= range.from && day <= range.to;
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** "7" dan "007" sama-sama menemukan pesanan 007. */
export function matchesNumber(order: Order, search: string): boolean {
  const digits = search.replace(/\D/g, "");
  return !digits || order.number.includes(digits);
}
