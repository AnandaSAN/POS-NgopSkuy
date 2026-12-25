// Bentuk data mengikuti tabel di PRD. Semua nilai uang adalah rupiah bulat.

export type Role = "kasir" | "admin";

export interface Profile {
  id: string;
  name: string;
  role: Role;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  price: number;
  photoUrl: string | null;
  isActive: boolean;
  isSoldOut: boolean;
  modifierGroupIds: string[];
}

export interface Modifier {
  id: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
  sortOrder: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  isRequired: boolean;
  /** 1 berarti pilihan tunggal, lebih dari 1 berarti boleh banyak. */
  maxSelect: number;
  modifiers: Modifier[];
}

export interface Catalog {
  categories: Category[];
  products: Product[];
  modifierGroups: ModifierGroup[];
}

export interface Settings {
  storeName: string;
  address: string;
  taxPercent: number;
}

export type OrderType = "takeaway" | "dine_in";
export type OrderStatus = "baru" | "diproses" | "selesai";
export type PaymentMethod = "tunai" | "qris";

export interface Discount {
  type: "percent" | "amount";
  value: number;
}

/** Nama dan harga disalin saat dijual agar transaksi lama tidak ikut berubah. */
export interface OrderItem {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  note: string;
  modifiers: { name: string; priceDelta: number }[];
}

export interface Payment {
  method: PaymentMethod;
  received: number;
  change: number;
  paidAt: string;
}

export interface Order {
  id: string;
  /** Mencegah transaksi ganda saat tombol bayar ditekan dua kali. */
  idempotencyKey: string;
  number: string;
  type: OrderType;
  tableNumber: string | null;
  customerName: string | null;
  status: OrderStatus;
  statusChangedAt: string;
  items: OrderItem[];
  subtotal: number;
  discount: Discount | null;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  total: number;
  payment: Payment;
  cashierId: string;
  createdAt: string;
}
