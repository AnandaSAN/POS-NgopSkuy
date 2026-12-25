import { describe, expect, it } from "vitest";
import type { Order, PaymentMethod } from "@/types";
import { axisTicks, changePercent, summarizeSales } from "./sales";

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

const NOW = "2026-12-25T05:00:00Z"; // 12.00 WIB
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
  const summary = summarizeSales(
    orders,
    { from: "2026-12-23", to: "2026-12-25" },
    NOW,
  );

  it("menghitung omzet setelah diskon dan tanpa pajak", () => {
    // (40.000 - 4.000) + 30.000 + 15.000
    expect(summary).toMatchObject({ revenue: 81000, count: 3 });
  });
  it("membagi per tanggal WIB dan mengisi hari kosong dengan nol", () => {
    const { periods } = summarizeSales(
      orders,
      { from: "2026-12-22", to: "2026-12-24" },
      NOW,
    );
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
      NOW,
    );
    expect(periods).toEqual([
      { key: "2026-12", revenue: 181000, count: 4 },
      { key: "2027-01", revenue: 0, count: 0 },
      { key: "2027-02", revenue: 5000, count: 1 },
    ]);
  });
  it("bernilai nol saat belum ada transaksi", () => {
    const day = { from: "2026-12-01", to: "2026-12-01" };
    expect(summarizeSales(orders, day, NOW)).toMatchObject({
      revenue: 0,
      count: 0,
      topProducts: [],
      periods: [],
    });
  });
});

describe("satu hari dan pembanding", () => {
  const oneDay = (day: string, list = orders) =>
    summarizeSales(list, { from: day, to: day }, NOW);

  it("membagi per jam WIB dari transaksi pertama sampai terakhir", () => {
    const list = [
      order("2026-12-25T01:59:00Z", 10000), // 08.59
      order("2026-12-25T04:00:00Z", 20000), // 11.00
    ];
    expect(oneDay("2026-12-25", list).periods).toEqual([
      { key: "2026-12-25T08", revenue: 10000, count: 1 },
      { key: "2026-12-25T09", revenue: 0, count: 0 },
      { key: "2026-12-25T10", revenue: 0, count: 0 },
      { key: "2026-12-25T11", revenue: 20000, count: 1 },
    ]);
  });
  it("membandingkan hari ini dengan kemarin sampai jam yang sama", () => {
    const list = [
      ...orders,
      order("2026-12-24T05:00:00Z", 7000), // 12.00, ikut dihitung
      order("2026-12-24T05:01:00Z", 90000), // 12.01, belum waktunya
    ];
    expect(oneDay("2026-12-25", list).previous).toEqual({
      revenue: 37000,
      count: 2,
    });
  });
  it("membandingkan dengan rentang sama panjang jika datanya cukup", () => {
    const from = (day: string) =>
      summarizeSales(orders, { from: day, to: "2026-12-25" }, NOW).previous;
    // Tanggal 20-22, tepat sejak transaksi pertama.
    expect(from("2026-12-23")).toEqual({ revenue: 100000, count: 1 });
    // Tanggal 18-21, toko belum buka di awal rentang.
    expect(from("2026-12-22")).toBeNull();
  });
  it("menghitung persen perubahan, kecuali jika pembandingnya nol", () => {
    expect(changePercent(112, 100)).toBe(12);
    expect(changePercent(50, 200)).toBe(-75);
    expect(changePercent(100, 0)).toBeNull();
  });
});

it("memakai angka bulat di sumbu grafik dan selalu mencakup nilai tertinggi", () => {
  expect(axisTicks(81000)).toEqual([0, 50000, 100000]);
  expect(axisTicks(800000)).toEqual([0, 200000, 400000, 600000, 800000]);
  expect(axisTicks(0)).toEqual([0]);
});
