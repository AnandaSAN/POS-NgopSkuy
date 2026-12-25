import type { Catalog, Discount, Modifier, OrderType, Product } from "@/types";
import { groupsFor, toSelection, validateSelection } from "./modifiers";
import { itemTotal } from "./pricing";

export const MAX_QUANTITY = 99;

/** Keranjang hanya menyimpan id. Nama dan harga selalu diambil dari menu terbaru. */
export interface CartLine {
  id: string;
  productId: string;
  modifierIds: string[];
  quantity: number;
  note: string;
}

export interface OrderDraft {
  /** Berganti setiap isi pesanan berubah, tetap sama saat pembayaran diulang. */
  idempotencyKey: string;
  lines: CartLine[];
  type: OrderType;
  tableNumber: string;
  customerName: string;
  discount: Discount | null;
}

export const emptyDraft: OrderDraft = {
  idempotencyKey: "",
  lines: [],
  type: "takeaway",
  tableNumber: "",
  customerName: "",
  discount: null,
};

export interface ResolvedLine extends CartLine {
  product: Product;
  modifiers: Modifier[];
  unitPrice: number;
  total: number;
  /** Alasan item tidak bisa dipesan, atau null jika bisa. */
  problem: string | null;
}

function clampQuantity(quantity: number): number {
  return Math.min(Math.max(quantity, 1), MAX_QUANTITY);
}

function isSame(a: CartLine, b: CartLine): boolean {
  return (
    a.productId === b.productId &&
    a.note === b.note &&
    a.modifierIds.join() === b.modifierIds.join()
  );
}

/**
 * Menambah atau mengganti baris berdasarkan id. Baris dengan menu, varian,
 * dan catatan yang sama digabung.
 */
export function saveLine(lines: CartLine[], line: CartLine): CartLine[] {
  const twin = lines.find((l) => l.id !== line.id && isSame(l, line));
  if (twin) {
    return lines
      .filter((l) => l.id !== line.id)
      .map((l) =>
        l.id === twin.id
          ? { ...l, quantity: clampQuantity(l.quantity + line.quantity) }
          : l,
      );
  }
  return lines.some((l) => l.id === line.id)
    ? lines.map((l) => (l.id === line.id ? line : l))
    : [...lines, line];
}

/** Jumlah 0 menghapus baris. */
export function setQuantity(
  lines: CartLine[],
  id: string,
  quantity: number,
): CartLine[] {
  if (quantity <= 0) return lines.filter((l) => l.id !== id);
  return lines.map((l) =>
    l.id === id ? { ...l, quantity: clampQuantity(quantity) } : l,
  );
}

/** Melengkapi baris dengan data menu. Produk yang tidak ada lagi dilewati. */
export function resolveLines(
  lines: CartLine[],
  catalog: Catalog,
): ResolvedLine[] {
  return lines.flatMap((line) => {
    const product = catalog.products.find((p) => p.id === line.productId);
    if (!product) return [];
    const groups = groupsFor(product, catalog);
    const modifiers = groups
      .flatMap((g) => g.modifiers)
      .filter((m) => line.modifierIds.includes(m.id));
    const category = catalog.categories.find(
      (c) => c.id === product.categoryId,
    );
    const invalidChoice =
      modifiers.length !== line.modifierIds.length ||
      Object.keys(
        validateSelection(groups, toSelection(groups, line.modifierIds)),
      ).length > 0;

    let problem: string | null = null;
    if (!product.isActive || !category?.isActive) problem = "Tidak dijual lagi";
    else if (product.isSoldOut) problem = "Habis";
    else if (invalidChoice) problem = "Varian berubah, pilih ulang";

    return {
      ...line,
      product,
      modifiers,
      unitPrice: product.price,
      total: itemTotal({
        unitPrice: product.price,
        quantity: line.quantity,
        modifiers,
      }),
      problem,
    };
  });
}
