import { describe, expect, it } from "vitest";
import type { NewOrder } from "@/services/contract";
import { buildOrder, nextOrderNumber } from "./create-order";
import { seedCatalog, seedSettings } from "./seed";

const now = "2026-12-25T03:00:00Z";
let counter = 0;
const context = {
  createId: () => `id-${counter++}`,
  number: "001",
  cashierId: "demo-kasir",
  now,
};
const input = (over: Partial<NewOrder> = {}): NewOrder => ({
  idempotencyKey: "k",
  type: "takeaway",
  tableNumber: "",
  customerName: "",
  items: [{ productId: "espresso", modifierIds: [], quantity: 2, note: "" }],
  discount: null,
  expectedTotal: 33000,
  payment: { method: "tunai", received: 50000 },
  ...over,
});
const build = (over?: Partial<NewOrder>) =>
  buildOrder(input(over), seedCatalog, seedSettings, context);

describe("buildOrder", () => {
  it("menyimpan salinan harga, pajak, dan kembalian", () => {
    expect(build()).toMatchObject({
      subtotal: 30000,
      taxPercent: 10,
      taxAmount: 3000,
      total: 33000,
      status: "baru",
      items: [{ name: "Espresso", unitPrice: 15000, quantity: 2 }],
      payment: { received: 50000, change: 17000 },
    });
  });
  it("mencatat QRIS sebesar total tanpa kembalian", () => {
    const { payment } = build({ payment: { method: "qris", received: 0 } });
    expect(payment).toMatchObject({ received: 33000, change: 0 });
  });
  it("menolak uang kurang, menu habis, meja kosong, dan harga lama", () => {
    expect(() =>
      build({ payment: { method: "tunai", received: 32999 } }),
    ).toThrow(/kurang/);
    expect(() =>
      build({
        items: [{ productId: "pisang", modifierIds: [], quantity: 1, note: "" }],
      }),
    ).toThrow(/Habis/);
    expect(() => build({ type: "dine_in", tableNumber: " " })).toThrow(/meja/);
    expect(() => build({ expectedTotal: 30000 })).toThrow(/berubah/);
    expect(() => build({ items: [] })).toThrow(/kosong/);
  });
});

it("memulai nomor dari 001 lagi pada hari berikutnya", () => {
  const order = { ...build(), number: "009" };
  expect(nextOrderNumber([], now)).toBe("001");
  expect(nextOrderNumber([order], now)).toBe("010");
  expect(nextOrderNumber([order], "2026-12-25T17:00:00Z")).toBe("001");
});
