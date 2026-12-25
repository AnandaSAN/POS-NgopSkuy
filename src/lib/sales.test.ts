import { describe, expect, it } from "vitest";
import type { Order, PaymentMethod } from "@/types";
import { axisTicks, summarizeSales } from "./sales";

function order(
  createdAt: string,
  subtotal: number,
  discountAmount = 0,
  method: PaymentMethod = "tunai",
  items: [name: string, quantity: number][] = [["Espresso", 1]],
): Order {
  return {
    createdAt,
    subtotal,
    discountAmount,
    total: Math.round((subtotal - discountAmount) * 1.1),
    payment: { method },
    items: items.map(([name, quantity]) => ({ name, quantity })),
  } as Order;
}

const orders = [
  order("2026-12-20T03:00:00Z", 100000),
  // 16.59 UTC masih tanggal 23, 17.00 UTC sudah tanggal 24 di WIB.
  order("2026-12-23T16:59:00Z", 40000, 4000, "qris", [
    ["Latte", 2],
    ["Espresso", 1],
  ]),
  order("2026-12-23T17:00:00Z", 30000, 0, "tunai", [
    ["Latte", 1],
    ["Latte", 1],
    ["Teh", 1],
  ]),
  order("2026-12-25T03:00:00Z", 15000),
];

describe("summarizeSales", () => {
  const summary = summarizeSales(orders, {
    from: "2026-12-23",
    to: "2026-12-25",
  });

  it("menghitung omzet setelah diskon dan tanpa pajak", () => {
    // (40.000 - 4.000) + 30.000 + 15.000
    expect(summary).toMatchObject({ revenue: 81000, count: 3 });
  });
  it("membagi per tanggal WIB dan mengisi hari kosong dengan nol", () => {
    const { periods } = summarizeSales(orders, {
      from: "2026-12-22",
      to: "2026-12-24",
    });
    expect(periods).toEqual([
      { key: "2026-12-22", revenue: 0, count: 0 },
      { key: "2026-12-23", revenue: 36000, count: 1 },
      { key: "2026-12-24", revenue: 30000, count: 1 },
    ]);
  });
  it("mengurutkan menu dari jumlah terjual, lalu nama", () => {
    expect(summary.topProducts).toEqual([
      { name: "Latte", quantity: 4 },
      { name: "Espresso", quantity: 2 },
      { name: "Teh", quantity: 1 },
    ]);
  });
  it("membagi omzet menurut metode bayar", () => {
    expect(summary.payments).toEqual([
      { method: "tunai", revenue: 45000, count: 2 },
      { method: "qris", revenue: 36000, count: 1 },
    ]);
  });
  it("mengelompokkan per bulan untuk rentang panjang, termasuk ganti tahun", () => {
    const { periods } = summarizeSales(
      [...orders, order("2027-02-01T03:00:00Z", 5000)],
      { from: "2020-01-01", to: "2027-02-28" },
    );
    expect(periods).toEqual([
      { key: "2026-12", revenue: 181000, count: 4 },
      { key: "2027-01", revenue: 0, count: 0 },
      { key: "2027-02", revenue: 5000, count: 1 },
    ]);
  });
  it("bernilai nol saat belum ada transaksi", () => {
    const day = { from: "2026-12-01", to: "2026-12-01" };
    expect(summarizeSales(orders, day)).toMatchObject({
      revenue: 0,
      count: 0,
      topProducts: [],
      periods: [{ key: "2026-12-01", revenue: 0, count: 0 }],
    });
  });
});

it("memakai angka bulat di sumbu grafik dan selalu mencakup nilai tertinggi", () => {
  expect(axisTicks(81000)).toEqual([0, 50000, 100000]);
  expect(axisTicks(800000)).toEqual([0, 200000, 400000, 600000, 800000]);
  expect(axisTicks(0)).toEqual([0]);
});
