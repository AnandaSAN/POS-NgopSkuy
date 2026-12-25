import { describe, expect, it } from "vitest";
import {
  calculateChange,
  calculateTotals,
  discountAmount,
  itemTotal,
  percentOf,
  suggestCash,
} from "./pricing";

const latte = {
  unitPrice: 26000,
  quantity: 2,
  modifiers: [{ priceDelta: 5000 }, { priceDelta: 6000 }],
};

describe("itemTotal", () => {
  it("menambahkan varian sebelum dikali jumlah", () => {
    expect(itemTotal(latte)).toBe(74000);
  });
});

describe("percentOf", () => {
  it("membulatkan ke rupiah terdekat", () => {
    expect(percentOf(14, 10)).toBe(1);
    expect(percentOf(15, 10)).toBe(2);
  });
  it("tidak salah bulat karena pecahan biner", () => {
    // 1.15 * 100 / 100 di floating point sedikit di bawah 1.15
    expect(percentOf(1000, 1.15)).toBe(12);
    expect(percentOf(50, 1.01)).toBe(1);
  });
});

describe("discountAmount", () => {
  it("menghitung persen dan rupiah", () => {
    expect(discountAmount(74000, { type: "percent", value: 15 })).toBe(11100);
    expect(discountAmount(74000, { type: "amount", value: 10000 })).toBe(10000);
    expect(discountAmount(74000, null)).toBe(0);
  });
  it("tidak melebihi subtotal dan tidak negatif", () => {
    expect(discountAmount(20000, { type: "amount", value: 50000 })).toBe(20000);
    expect(discountAmount(20000, { type: "percent", value: 150 })).toBe(20000);
    expect(discountAmount(20000, { type: "amount", value: -5000 })).toBe(0);
  });
});

describe("calculateTotals", () => {
  it("mengenakan pajak setelah diskon", () => {
    const items = [latte, { unitPrice: 15000, quantity: 1, modifiers: [] }];
    expect(
      calculateTotals(items, { type: "amount", value: 9000 }, 10),
    ).toEqual({
      subtotal: 89000,
      discountAmount: 9000,
      taxAmount: 8000,
      total: 88000,
    });
  });
  it("aman untuk keranjang kosong, pajak 0, dan diskon penuh", () => {
    const zero = { subtotal: 0, discountAmount: 0, taxAmount: 0, total: 0 };
    expect(calculateTotals([], { type: "amount", value: 5000 }, 10)).toEqual(
      zero,
    );
    expect(calculateTotals([latte], null, 0).total).toBe(74000);
    expect(
      calculateTotals([latte], { type: "percent", value: 100 }, 10).total,
    ).toBe(0);
  });
});

describe("calculateChange", () => {
  it("menghitung kembalian dan menerima uang pas", () => {
    expect(calculateChange(88000, 100000)).toEqual({ ok: true, change: 12000 });
    expect(calculateChange(88000, 88000)).toEqual({ ok: true, change: 0 });
  });
  it("menolak uang kurang", () => {
    expect(calculateChange(88000, 87999)).toEqual({ ok: false, shortage: 1 });
  });
});

describe("suggestCash", () => {
  it("menawarkan pecahan di atas total tanpa duplikat", () => {
    expect(suggestCash(27500)).toEqual([30000, 50000, 100000]);
    expect(suggestCash(88000)).toEqual([90000, 100000]);
    expect(suggestCash(100000)).toEqual([]);
    expect(suggestCash(0)).toEqual([]);
  });
});
