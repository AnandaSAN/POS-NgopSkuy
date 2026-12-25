import { describe, expect, it } from "vitest";
import { seedCatalog } from "@/services/mock/seed";
import { resolveLines, saveLine, setQuantity, type CartLine } from "./cart";

const line = (over: Partial<CartLine> = {}): CartLine => ({
  id: "a",
  productId: "espresso",
  modifierIds: [],
  quantity: 1,
  note: "",
  ...over,
});

describe("saveLine", () => {
  it("menggabungkan item yang sama persis", () => {
    const lines = saveLine([line()], line({ id: "b", quantity: 2 }));
    expect(lines).toEqual([line({ quantity: 3 })]);
  });
  it("memisahkan item dengan catatan berbeda", () => {
    expect(saveLine([line()], line({ id: "b", note: "panas" }))).toHaveLength(2);
  });
  it("mengganti baris saat diubah, lalu menggabung jika jadi sama", () => {
    const two = [line(), line({ id: "b", note: "x" })];
    expect(saveLine(two, line({ id: "b", note: "y" }))[1].note).toBe("y");
    expect(saveLine(two, line({ id: "b" }))).toEqual([line({ quantity: 2 })]);
  });
});

it("menghapus baris saat jumlahnya nol", () => {
  expect(setQuantity([line()], "a", 0)).toEqual([]);
  expect(setQuantity([line()], "a", 500)[0].quantity).toBe(99);
});

describe("resolveLines", () => {
  it("menghitung harga beserta varian", () => {
    const [resolved] = resolveLines(
      [
        line({
          productId: "latte",
          modifierIds: ["suhu-1", "ukuran-2", "gula-1", "tambahan-kopi-1"],
          quantity: 2,
        }),
      ],
      seedCatalog,
    );
    expect(resolved.total).toBe((26000 + 5000 + 6000) * 2);
    expect(resolved.problem).toBeNull();
  });
  it("menandai menu habis, nonaktif, dan varian yang tidak lengkap", () => {
    const problemOf = (over: Partial<CartLine>, catalog = seedCatalog) =>
      resolveLines([line(over)], catalog)[0].problem;
    expect(problemOf({ productId: "pisang" })).toBe("Habis");
    expect(problemOf({ productId: "latte" })).toMatch(/pilih ulang/);
    const closed = {
      ...seedCatalog,
      categories: seedCatalog.categories.map((c) => ({ ...c, isActive: false })),
    };
    expect(problemOf({}, closed)).toBe("Tidak dijual lagi");
  });
});
