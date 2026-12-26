import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { AdminError, OrderError, type NewOrder } from "@/services/contract";
import { createDataServices } from "./data";

type Result = { data: unknown; error: unknown };

function setup(result: Partial<Result> = {}) {
  const rpc = vi.fn(async () => ({ data: null, error: null, ...result }));
  const remove = vi.fn(async () => ({ error: null }));
  const client = {
    rpc,
    storage: { from: () => ({ remove }) },
  } as unknown as SupabaseClient;
  const onChange = vi.fn();
  const services = createDataServices(() => client, onChange);
  return { services, rpc, remove, onChange };
}

const order = {} as NewOrder;
const product = {
  id: "latte",
  categoryId: "kopi",
  name: "Latte",
  price: 1,
  photoUrl: null,
  isActive: true,
  modifierGroupIds: [],
};

describe("kesalahan dari database", () => {
  it("menampilkan pesan yang memang ditulis untuk pengguna", async () => {
    const { services, onChange } = setup({
      error: { code: "P0001", message: "Latte: Habis." },
    });
    await expect(services.createOrder(order)).rejects.toEqual(
      new OrderError("Latte: Habis."),
    );
    await expect(services.saveProduct(product)).rejects.toBeInstanceOf(
      AdminError,
    );
    expect(onChange).not.toHaveBeenCalled();
  });
  it("menjelaskan nama kembar dan menyembunyikan kesalahan teknis", async () => {
    const duplicate = setup({ error: { code: "23505", message: "key" } });
    await expect(duplicate.services.saveProduct(product)).rejects.toThrow(
      /sudah dipakai/,
    );
    const offline = setup({ error: { code: "", message: "Failed to fetch" } });
    await expect(
      offline.services.createOrder(order),
    ).rejects.not.toBeInstanceOf(OrderError);
  });
});

it("hanya menghapus foto lama yang ada di penyimpanan", async () => {
  const uploaded = setup({
    data: "https://x.supabase.co/storage/v1/object/public/menu/a.jpg",
  });
  await uploaded.services.saveProduct(product);
  expect(uploaded.remove).toHaveBeenCalledWith(["a.jpg"]);
  expect(uploaded.onChange).toHaveBeenCalledTimes(1);

  const sample = setup({ data: "/menu/latte.webp" });
  await sample.services.saveProduct(product);
  expect(sample.remove).not.toHaveBeenCalled();
});

it("tidak meminta riwayat selama rentang tanggal belum benar", async () => {
  const { services, rpc } = setup();
  expect(await services.getOrders({ from: "", to: "2026-12-26" })).toEqual([]);
  const reversed = { from: "2026-12-27", to: "2026-12-26" };
  expect(await services.getOrders(reversed)).toEqual([]);
  expect(rpc).not.toHaveBeenCalled();
});

it("melengkapi jam tanpa transaksi di dashboard", async () => {
  const { services, rpc } = setup({
    data: {
      periods: [
        { key: "2026-12-26T08", revenue: 5, count: 1 },
        { key: "2026-12-26T10", revenue: 7, count: 1 },
      ],
    },
  });
  const day = { from: "2026-12-26", to: "2026-12-26" };
  const { periods } = await services.getSalesSummary(day);
  expect(periods.map((p) => p.revenue)).toEqual([5, 0, 7]);
  expect(rpc).toHaveBeenCalledWith("get_sales_summary", {
    p_from: day.from,
    p_to: day.to,
    p_unit: "hour",
  });
});
