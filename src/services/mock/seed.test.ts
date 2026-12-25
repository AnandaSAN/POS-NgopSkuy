import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  defaultSelection,
  groupsFor,
  toggleModifier,
  validateSelection,
} from "@/lib/modifiers";
import { seedCatalog } from "./seed";

const find = (id: string) => seedCatalog.products.find((p) => p.id === id)!;

describe("data contoh", () => {
  it("punya id unik dan hubungan yang lengkap", () => {
    const { categories, products, modifierGroups } = seedCatalog;
    for (const list of [
      categories,
      products,
      modifierGroups,
      modifierGroups.flatMap((g) => g.modifiers),
    ]) {
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
    for (const p of products) {
      expect(categories.some((c) => c.id === p.categoryId)).toBe(true);
      expect(groupsFor(p, seedCatalog)).toHaveLength(p.modifierGroupIds.length);
    }
  });

  it("punya file gambar untuk setiap menu", () => {
    for (const p of seedCatalog.products) {
      expect(existsSync(`public${p.photoUrl}`), p.name).toBe(true);
    }
  });

  it("bisa langsung dipesan dengan pilihan bawaan di setiap menu", () => {
    for (const p of seedCatalog.products) {
      const groups = groupsFor(p, seedCatalog);
      expect(validateSelection(groups, defaultSelection(groups))).toEqual({});
    }
  });
});

describe("aturan varian", () => {
  const groups = groupsFor(find("latte"), seedCatalog);
  const base = defaultSelection(groups);

  it("menolak grup wajib yang kosong", () => {
    expect(validateSelection(groups, { ...base, suhu: [] })).toHaveProperty(
      "suhu",
    );
  });
  it("menolak pilihan melebihi batas", () => {
    expect(
      validateSelection(groups, { ...base, ukuran: ["ukuran-1", "ukuran-2"] }),
    ).toHaveProperty("ukuran");
  });
  it("menerima beberapa tambahan sampai batas", () => {
    const tambahan = [1, 2, 3].map((n) => `tambahan-kopi-${n}`);
    expect(
      validateSelection(groups, { ...base, "tambahan-kopi": tambahan }),
    ).toEqual({});
  });
  it("menolak pilihan yang tidak dikenal", () => {
    expect(validateSelection(groups, { ...base, gula: ["x"] })).toHaveProperty(
      "gula",
    );
  });
});

describe("toggleModifier", () => {
  const byId = (id: string) =>
    seedCatalog.modifierGroups.find((g) => g.id === id)!;

  it("mengganti pilihan tunggal wajib tanpa bisa mengosongkannya", () => {
    expect(toggleModifier(byId("suhu"), ["suhu-1"], "suhu-2")).toEqual([
      "suhu-2",
    ]);
    expect(toggleModifier(byId("suhu"), ["suhu-1"], "suhu-1")).toEqual([
      "suhu-1",
    ]);
  });
  it("berhenti menambah saat batas tercapai", () => {
    const full = ["topping-1", "topping-2"];
    expect(toggleModifier(byId("topping"), full, "topping-3")).toEqual(full);
    expect(toggleModifier(byId("topping"), full, "topping-1")).toEqual([
      "topping-2",
    ]);
  });
});
