import { describe, expect, it } from "vitest";
import { seedCatalog } from "@/services/mock/seed";
import {
  moveCategory,
  putCategory,
  putGroup,
  putProduct,
  removeGroup,
  sortedCategories,
  validateCategory,
  validateGroup,
  validateProduct,
  type GroupInput,
  type ProductInput,
} from "./menu";

const product: ProductInput = {
  id: "baru",
  categoryId: "kopi",
  name: "Affogato",
  price: 28000,
  isActive: true,
  modifierGroupIds: [],
};
const option = (id: string, isDefault = false) => ({
  id,
  name: `Pilihan ${id}`,
  priceDelta: 0,
  isDefault,
});
const group = (over: Partial<GroupInput> = {}): GroupInput => ({
  id: "es",
  name: "Es",
  isRequired: true,
  maxSelect: 1,
  modifiers: [option("a", true), option("b")],
  ...over,
});

describe("kategori", () => {
  it("menolak nama kosong atau kembar, tetapi boleh menyimpan ulang", () => {
    const check = (id: string, name: string) =>
      validateCategory({ id, name, isActive: true }, seedCatalog);
    expect(check("x", "  ")).toHaveProperty("name");
    expect(check("x", " KOPI ")).toHaveProperty("name");
    expect(check("kopi", "Kopi")).toEqual({});
  });
  it("menaruh kategori baru di akhir dan bisa menggesernya", () => {
    const ids = (catalog: typeof seedCatalog) =>
      sortedCategories(catalog).map((c) => c.id);
    const added = putCategory(seedCatalog, {
      id: "promo",
      name: "Promo",
      isActive: true,
    });
    expect(ids(added).at(-1)).toBe("promo");
    expect(ids(moveCategory(added, "promo", -1)).slice(-2)).toEqual([
      "promo",
      "makanan",
    ]);
    expect(ids(moveCategory(added, "promo", 1))).toEqual(ids(added));
  });
});

describe("produk", () => {
  it("menolak isian yang belum lengkap atau nama kembar", () => {
    expect(validateProduct(product, seedCatalog)).toEqual({});
    expect(
      validateProduct(
        { ...product, name: "espresso", price: null, categoryId: "" },
        seedCatalog,
      ),
    ).toEqual({
      name: expect.any(String),
      price: expect.any(String),
      categoryId: expect.any(String),
    });
  });
  it("mempertahankan tanda habis dan foto saat diubah", () => {
    const old = seedCatalog.products.find((p) => p.id === "pisang")!;
    const { products } = putProduct(seedCatalog, {
      ...product,
      id: "pisang",
      name: "Pisang goreng keju",
    });
    expect(products.find((p) => p.id === "pisang")).toMatchObject({
      name: "Pisang goreng keju",
      isSoldOut: true,
      photoUrl: old.photoUrl,
    });
  });
});

describe("grup varian", () => {
  it("menerima tunggal, banyak, dan tanpa pilihan bawaan", () => {
    expect(validateGroup(group())).toEqual({});
    expect(validateGroup(group({ maxSelect: 2 }))).toEqual({});
    expect(validateGroup(group({ modifiers: [option("a")] }))).toEqual({});
  });
  it("menolak pilihan kosong, kembar, atau tidak ada", () => {
    expect(validateGroup(group({ modifiers: [] }))).toHaveProperty("modifiers");
    const twin = { ...option("b"), name: " pilihan A" };
    expect(
      validateGroup(group({ modifiers: [option("a"), twin] })),
    ).toHaveProperty("b");
    expect(
      validateGroup(group({ modifiers: [{ ...option("a"), name: " " }] })),
    ).toHaveProperty("a");
  });
  it("menolak batas dan jumlah bawaan yang tidak masuk akal", () => {
    expect(validateGroup(group({ maxSelect: 3 }))).toHaveProperty("maxSelect");
    expect(validateGroup(group({ maxSelect: 0 }))).toHaveProperty("maxSelect");
    const defaults = [option("a", true), option("b", true)];
    expect(validateGroup(group({ modifiers: defaults }))).toHaveProperty(
      "modifiers",
    );
  });
  it("mengurutkan pilihan sesuai daftar dan melepas grup yang dihapus", () => {
    const added = putGroup(seedCatalog, group());
    expect(added.modifierGroups.at(-1)?.modifiers.map((m) => m.sortOrder)).toEqual(
      [1, 2],
    );
    const removed = removeGroup(seedCatalog, "suhu");
    expect(removed.modifierGroups.some((g) => g.id === "suhu")).toBe(false);
    expect(
      removed.products.some((p) => p.modifierGroupIds.includes("suhu")),
    ).toBe(false);
  });
});
