import type { Catalog, Category, ModifierGroup, Product } from "@/types";

/** Data yang diisi admin. Id dibuat di form, jadi aman disimpan dua kali. */
export type CategoryInput = Pick<Category, "id" | "name" | "isActive">;

export type ProductInput = Pick<
  Product,
  "id" | "categoryId" | "name" | "price" | "isActive" | "modifierGroupIds"
>;

/** Isi form produk, harganya boleh masih kosong. */
export type ProductDraft = Omit<ProductInput, "price"> & {
  price: number | null;
};

/** Urutan pilihan mengikuti urutannya di daftar. */
export type GroupInput = Omit<ModifierGroup, "modifiers"> & {
  modifiers: Omit<ModifierGroup["modifiers"][number], "sortOrder">[];
};

/** Pesan kesalahan per isian. Objek kosong berarti sah. */
export type FieldErrors = Partial<Record<string, string>>;

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function nameError(
  input: { id: string; name: string },
  existing: { id: string; name: string }[],
): FieldErrors {
  if (!input.name.trim()) return { name: "Isi nama dulu" };
  const isTaken = existing.some(
    (other) => other.id !== input.id && sameName(other.name, input.name),
  );
  return isTaken ? { name: "Nama ini sudah dipakai" } : {};
}

export function validateCategory(
  input: CategoryInput,
  catalog: Catalog,
): FieldErrors {
  return nameError(input, catalog.categories);
}

export function validateProduct(
  input: ProductDraft,
  catalog: Catalog,
): FieldErrors {
  const errors = nameError(input, catalog.products);
  if (!catalog.categories.some((c) => c.id === input.categoryId)) {
    errors.categoryId = "Pilih kategori dulu";
  }
  if (input.price === null) errors.price = "Isi harga dulu";
  return errors;
}

/**
 * Nama grup boleh sama, misalnya "Ukuran" untuk minuman dan makanan dengan
 * harga berbeda. Kesalahan tiap pilihan memakai id pilihannya sebagai kunci.
 */
export function validateGroup(input: GroupInput): FieldErrors {
  const errors: FieldErrors = nameError(input, []);
  const { modifiers, maxSelect } = input;
  if (modifiers.length === 0) errors.modifiers = "Tambahkan minimal 1 pilihan";
  modifiers.forEach((modifier, index) => {
    if (!modifier.name.trim()) {
      errors[modifier.id] = "Isi nama pilihan";
    } else if (
      modifiers.slice(0, index).some((m) => sameName(m.name, modifier.name))
    ) {
      errors[modifier.id] = "Pilihan ini sudah ada";
    }
  });
  if (maxSelect < 1) {
    errors.maxSelect = "Minimal 2";
  } else if (maxSelect > 1 && maxSelect > modifiers.length) {
    errors.maxSelect =
      modifiers.length < 2
        ? "Butuh minimal 2 pilihan"
        : `Paling banyak ${modifiers.length}, sesuai jumlah pilihan`;
  }
  if (modifiers.filter((m) => m.isDefault).length > Math.max(maxSelect, 1)) {
    errors.modifiers = `Pilihan bawaan maksimal ${maxSelect}`;
  }
  return errors;
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];
}

export function sortedCategories(catalog: Catalog): Category[] {
  return [...catalog.categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Kategori baru ditaruh paling akhir. */
export function putCategory(catalog: Catalog, input: CategoryInput): Catalog {
  const existing = catalog.categories.find((c) => c.id === input.id);
  const last = Math.max(0, ...catalog.categories.map((c) => c.sortOrder));
  return {
    ...catalog,
    categories: upsert(catalog.categories, {
      ...input,
      name: input.name.trim(),
      sortOrder: existing?.sortOrder ?? last + 1,
    }),
  };
}

/** Menukar item dengan tetangganya. Tidak berubah jika sudah di ujung. */
export function moveItem<T>(list: T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export function moveCategory(
  catalog: Catalog,
  id: string,
  step: -1 | 1,
): Catalog {
  const sorted = sortedCategories(catalog);
  const index = sorted.findIndex((c) => c.id === id);
  return {
    ...catalog,
    categories: moveItem(sorted, index, step).map((category, position) => ({
      ...category,
      sortOrder: position + 1,
    })),
  };
}

/** Tanda habis dan foto tidak diatur dari form, jadi nilainya dipertahankan. */
export function putProduct(catalog: Catalog, input: ProductInput): Catalog {
  const existing = catalog.products.find((p) => p.id === input.id);
  return {
    ...catalog,
    products: upsert(catalog.products, {
      ...input,
      name: input.name.trim(),
      modifierGroupIds: input.modifierGroupIds.filter((id) =>
        catalog.modifierGroups.some((g) => g.id === id),
      ),
      photoUrl: existing?.photoUrl ?? null,
      isSoldOut: existing?.isSoldOut ?? false,
    }),
  };
}

export function markSoldOut(
  catalog: Catalog,
  productId: string,
  isSoldOut: boolean,
): Catalog {
  return {
    ...catalog,
    products: catalog.products.map((p) =>
      p.id === productId ? { ...p, isSoldOut } : p,
    ),
  };
}

export function putGroup(catalog: Catalog, input: GroupInput): Catalog {
  return {
    ...catalog,
    modifierGroups: upsert(catalog.modifierGroups, {
      ...input,
      name: input.name.trim(),
      modifiers: input.modifiers.map((modifier, index) => ({
        ...modifier,
        name: modifier.name.trim(),
        sortOrder: index + 1,
      })),
    }),
  };
}

/** Menghapus grup sekaligus melepasnya dari semua produk. */
export function removeGroup(catalog: Catalog, groupId: string): Catalog {
  return {
    ...catalog,
    modifierGroups: catalog.modifierGroups.filter((g) => g.id !== groupId),
    products: catalog.products.map((p) => ({
      ...p,
      modifierGroupIds: p.modifierGroupIds.filter((id) => id !== groupId),
    })),
  };
}

export function productsUsing(catalog: Catalog, groupId: string): Product[] {
  return catalog.products.filter((p) => p.modifierGroupIds.includes(groupId));
}
