import type { CategoryInput, GroupInput, ProductInput } from "@/lib/menu";
import type { DayRange } from "@/lib/orders";
import type { SalesSummary } from "@/lib/sales";
import type {
  Catalog,
  Discount,
  Order,
  OrderStatus,
  OrderType,
  PaymentMethod,
  Profile,
  Settings,
} from "@/types";

export interface NewOrder {
  idempotencyKey: string;
  type: OrderType;
  tableNumber: string;
  customerName: string;
  items: {
    productId: string;
    modifierIds: string[];
    quantity: number;
    note: string;
  }[];
  discount: Discount | null;
  /** Total yang dilihat kasir. Ditolak jika harga ternyata sudah berubah. */
  expectedTotal: number;
  payment: { method: PaymentMethod; received: number };
}

/** Kesalahan yang pesannya boleh ditampilkan apa adanya ke kasir. */
export class OrderError extends Error {}

export class SignInError extends Error {}

/** Kesalahan kelola menu dan pengaturan yang pesannya boleh ditampilkan. */
export class AdminError extends Error {}

/**
 * Satu-satunya jalan halaman mengambil dan mengubah data.
 * Aplikasi memakai versi Supabase, versi contoh di `mock` hanya untuk uji.
 */
export interface PosServices {
  /** Null jika belum masuk. */
  getProfile(): Promise<Profile | null>;
  /** Melempar SignInError jika email atau kata sandi salah. */
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  getCatalog(): Promise<Catalog>;
  getSettings(): Promise<Settings>;
  /** Hanya untuk admin. Transaksi lama tetap memakai pajak saat dijual. */
  saveSettings(settings: Settings): Promise<void>;
  /**
   * Menambah jika id belum ada, mengubah jika sudah ada. Semua pengubah menu
   * hanya untuk admin, kecuali setSoldOut. Melempar AdminError jika ditolak.
   */
  saveCategory(input: CategoryInput): Promise<void>;
  moveCategory(categoryId: string, step: -1 | 1): Promise<void>;
  /** Mengembalikan alamat foto untuk `photoUrl`. Hanya untuk admin. */
  uploadPhoto(photo: Blob): Promise<string>;
  /** Foto lama yang diganti ikut dihapus. */
  saveProduct(input: ProductInput): Promise<void>;
  /** Boleh dipakai kasir. Berlaku sampai diubah lagi. */
  setSoldOut(productId: string, isSoldOut: boolean): Promise<void>;
  saveModifierGroup(input: GroupInput): Promise<void>;
  /** Grup juga dilepas dari semua produk yang memakainya. */
  deleteModifierGroup(groupId: string): Promise<void>;
  /**
   * Menyimpan pesanan lunas. Kunci yang sama selalu mengembalikan pesanan
   * yang sama, jadi aman dipanggil dua kali.
   */
  createOrder(input: NewOrder): Promise<Order>;
  /** Pesanan yang belum selesai, ditambah yang selesai hari ini. */
  getQueue(): Promise<Record<OrderStatus, Order[]>>;
  setOrderStatus(orderId: string, status: OrderStatus): Promise<void>;
  /** Admin mendapat rentang yang diminta, kasir selalu hanya hari ini. */
  getOrders(range: DayRange): Promise<Order[]>;
  /** Ringkasan untuk dashboard, hanya untuk admin. */
  getSalesSummary(range: DayRange): Promise<SalesSummary>;
  /** Mengganti semua menu, pengaturan, dan transaksi. Hanya untuk admin. */
  resetDemoData(): Promise<void>;
  /** Dipanggil saat data mungkin berubah, termasuk dari perangkat lain. */
  subscribe(onChange: () => void): () => void;
}
