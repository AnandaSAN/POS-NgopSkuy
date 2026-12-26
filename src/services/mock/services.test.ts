import { beforeEach, describe, expect, it, vi } from "vitest";
import { demoAccounts } from "@/lib/demo-accounts";
import { toDayKey } from "@/lib/format";
import { matchesNumber } from "@/lib/orders";
import type { NewOrder } from "@/services/contract";
import type { Role } from "@/types";
import { mockServices as services } from ".";

const NOW = new Date("2026-12-25T07:00:00Z"); // 14.00 WIB
const DAY = 86_400_000;
const today = toDayKey(NOW.toISOString());
const longAgo = { from: "2026-01-01", to: today };

const newOrder: NewOrder = {
  idempotencyKey: "kunci",
  type: "takeaway",
  tableNumber: "",
  customerName: "",
  items: [{ productId: "espresso", modifierIds: [], quantity: 1, note: "" }],
  discount: null,
  expectedTotal: 16500,
  payment: { method: "qris", received: 0 },
};

const signIn = (role: Role) =>
  services.signIn(demoAccounts[role].email, demoAccounts[role].password);

beforeEach(() => {
  const store = new Map<string, string>();
  vi.useFakeTimers({ now: NOW });
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
  });
});

describe("login", () => {
  it("menolak kata sandi salah dan membedakan peran", async () => {
    expect(await services.getProfile()).toBeNull();
    await expect(
      services.signIn(demoAccounts.admin.email, "salah"),
    ).rejects.toThrow(/salah/);
    await services.signIn(" KASIR@ngopskuy.test ", demoAccounts.kasir.password);
    expect((await services.getProfile())?.role).toBe("kasir");
    await services.signOut();
    expect(await services.getProfile()).toBeNull();
  });
  it("menolak pesanan dan riwayat tanpa login", async () => {
    await expect(services.createOrder(newOrder)).rejects.toThrow(/Sesi/);
    expect(await services.getOrders(longAgo)).toEqual([]);
  });
});

describe("antrean", () => {
  it("menerima pesanan lunas sekali saja lalu memindahkan statusnya", async () => {
    await signIn("kasir");
    const before = (await services.getQueue()).baru.length;
    const order = await services.createOrder(newOrder);
    expect((await services.createOrder(newOrder)).id).toBe(order.id);

    let queue = await services.getQueue();
    expect(queue.baru).toHaveLength(before + 1);
    expect(queue.baru.at(-1)?.id).toBe(order.id);

    await services.setOrderStatus(order.id, "diproses");
    queue = await services.getQueue();
    expect(queue.diproses.at(-1)?.id).toBe(order.id);

    vi.advanceTimersByTime(60 * 60_000);
    await services.setOrderStatus(order.id, "selesai");
    expect((await services.getQueue()).selesai[0].id).toBe(order.id);
  });
  it("menyimpan pesanan kemarin yang belum selesai, bukan yang sudah", async () => {
    const before = await services.getQueue();
    expect(before.selesai.length).toBeGreaterThan(0);
    vi.setSystemTime(NOW.getTime() + DAY);
    const after = await services.getQueue();
    expect(after.baru).toEqual(before.baru);
    expect(after.selesai).toEqual([]);
  });
});

describe("riwayat", () => {
  it("membatasi kasir ke hari ini, admin sesuai rentang", async () => {
    await signIn("kasir");
    const days = (orders: { createdAt: string }[]) =>
      new Set(orders.map((order) => toDayKey(order.createdAt)));
    expect([...days(await services.getOrders(longAgo))]).toEqual([today]);

    await signIn("admin");
    expect(days(await services.getOrders(longAgo)).size).toBe(14);
    const oneDay = { from: "2026-12-20", to: "2026-12-20" };
    expect([...days(await services.getOrders(oneDay))]).toEqual(["2026-12-20"]);
  });
  it("mencari nomor dengan atau tanpa nol di depan", async () => {
    await signIn("admin");
    const [order] = (await services.getOrders(longAgo)).filter(
      (o) => o.number === "007",
    );
    expect(matchesNumber(order, "7")).toBe(true);
    expect(matchesNumber(order, "007")).toBe(true);
    expect(matchesNumber(order, "8")).toBe(false);
  });
  it("punya data contoh dengan id dan nomor harian yang unik", async () => {
    await signIn("admin");
    const orders = await services.getOrders(longAgo);
    const keys = orders.map((o) => toDayKey(o.createdAt) + o.number);
    expect(new Set(keys).size).toBe(orders.length);
    expect(new Set(orders.map((o) => o.id)).size).toBe(orders.length);
    expect(orders.every((o) => o.createdAt <= NOW.toISOString())).toBe(true);
  });
});

describe("kelola menu", () => {
  const espresso = {
    id: "espresso",
    categoryId: "kopi",
    name: "Espresso ganda",
    price: 20000,
    photoUrl: null,
    isActive: true,
    modifierGroupIds: [],
  };

  it("menolak kasir, kecuali untuk menandai habis", async () => {
    await expect(services.setSoldOut("espresso", true)).rejects.toThrow(/Sesi/);
    await signIn("kasir");
    const before = await services.getCatalog();
    await expect(services.saveProduct(espresso)).rejects.toThrow(/admin/);
    await expect(services.deleteModifierGroup("suhu")).rejects.toThrow(/admin/);
    expect(await services.getCatalog()).toEqual(before);

    await services.setSoldOut("espresso", true);
    await expect(services.createOrder(newOrder)).rejects.toThrow(/Habis/);
    await services.setSoldOut("espresso", false);
    expect((await services.createOrder(newOrder)).total).toBe(16500);
  });

  it("memakai harga baru tanpa mengubah transaksi lama", async () => {
    await signIn("admin");
    const latte = {
      productId: "latte",
      modifierIds: ["suhu-1", "ukuran-2", "gula-1"],
      quantity: 1,
      note: "",
    };
    // (15.000 + 26.000 + 5.000) + pajak 10%
    await services.createOrder({
      ...newOrder,
      items: [...newOrder.items, latte],
      expectedTotal: 50600,
    });
    const before = structuredClone(await services.getOrders(longAgo));

    await services.saveProduct(espresso);
    await services.deleteModifierGroup("ukuran");
    await services.saveCategory({
      id: "kopi-susu",
      name: "Susu",
      isActive: false,
    });
    expect(await services.getOrders(longAgo)).toEqual(before);

    const next = { ...newOrder, idempotencyKey: "kunci-2" };
    await expect(services.createOrder(next)).rejects.toThrow(/berubah/);
    const order = await services.createOrder({ ...next, expectedTotal: 22000 });
    expect(order.items[0]).toMatchObject({
      name: "Espresso ganda",
      unitPrice: 20000,
    });
  });
});

it("memberi ringkasan penjualan hanya ke admin, termasuk pesanan baru", async () => {
  const range = { from: today, to: today };
  await signIn("kasir");
  await expect(services.getSalesSummary(range)).rejects.toThrow(/admin/);

  await signIn("admin");
  const before = await services.getSalesSummary(range);
  await services.createOrder(newOrder);
  const after = await services.getSalesSummary(range);
  expect(after.count).toBe(before.count + 1);
  expect(after.revenue).toBe(before.revenue + 15000);
});

it("memakai pajak baru tanpa mengubah transaksi lama, dan menolak kasir", async () => {
  const settings = await services.getSettings();
  await signIn("kasir");
  await expect(
    services.saveSettings({ ...settings, taxPercent: 0 }),
  ).rejects.toThrow(/admin/);

  await signIn("admin");
  await services.createOrder(newOrder);
  const before = structuredClone(await services.getOrders(longAgo));
  await services.saveSettings({ ...settings, taxPercent: 11.5 });
  expect(await services.getOrders(longAgo)).toEqual(before);

  const next = { ...newOrder, idempotencyKey: "kunci-2" };
  await expect(services.createOrder(next)).rejects.toThrow(/berubah/);
  // 15.000 x 11,5% = 1.725
  const order = await services.createOrder({ ...next, expectedTotal: 16725 });
  expect(order).toMatchObject({ taxPercent: 11.5, taxAmount: 1725 });
});
