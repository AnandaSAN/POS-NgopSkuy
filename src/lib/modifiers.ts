import type { Catalog, ModifierGroup, Product } from "@/types";

/** Id pilihan yang dipilih, per id grup. */
export type Selection = Record<string, string[]>;

/** Grup varian milik produk, sesuai urutan di produk. */
export function groupsFor(product: Product, catalog: Catalog): ModifierGroup[] {
  return product.modifierGroupIds.flatMap(
    (id) => catalog.modifierGroups.find((g) => g.id === id) ?? [],
  );
}

export function defaultSelection(groups: ModifierGroup[]): Selection {
  return Object.fromEntries(
    groups.map((g) => [
      g.id,
      g.modifiers.filter((m) => m.isDefault).map((m) => m.id),
    ]),
  );
}

/** Pesan kesalahan per id grup. Objek kosong berarti pilihan sah. */
export function validateSelection(
  groups: ModifierGroup[],
  selection: Selection,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const group of groups) {
    const chosen = selection[group.id] ?? [];
    if (chosen.some((id) => !group.modifiers.some((m) => m.id === id))) {
      errors[group.id] = `Pilihan ${group.name} tidak tersedia`;
    } else if (group.isRequired && chosen.length === 0) {
      errors[group.id] = `Pilih ${group.name} dulu`;
    } else if (chosen.length > group.maxSelect) {
      errors[group.id] = `${group.name} maksimal ${group.maxSelect} pilihan`;
    }
  }
  return errors;
}

/** Pilihan baru setelah satu opsi ditekan. */
export function toggleModifier(
  group: ModifierGroup,
  chosen: string[],
  modifierId: string,
): string[] {
  const isChosen = chosen.includes(modifierId);
  if (group.maxSelect === 1) {
    return isChosen && !group.isRequired ? [] : [modifierId];
  }
  if (isChosen) return chosen.filter((id) => id !== modifierId);
  return chosen.length < group.maxSelect ? [...chosen, modifierId] : chosen;
}

/** Menyusun ulang daftar id pilihan menjadi pilihan per grup. */
export function toSelection(
  groups: ModifierGroup[],
  modifierIds: string[],
): Selection {
  return Object.fromEntries(
    groups.map((g) => [
      g.id,
      g.modifiers.filter((m) => modifierIds.includes(m.id)).map((m) => m.id),
    ]),
  );
}

/** Daftar id pilihan dengan urutan tetap, sesuai urutan grup dan opsi. */
export function toModifierIds(
  groups: ModifierGroup[],
  selection: Selection,
): string[] {
  return groups.flatMap((g) =>
    g.modifiers
      .filter((m) => selection[g.id]?.includes(m.id))
      .map((m) => m.id),
  );
}
