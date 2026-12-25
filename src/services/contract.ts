import type { DayRange } from "@/lib/orders";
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

/**
 * Satu-satunya jalan halaman mengambil dan mengubah data.
 * Tahap 0-3 memakai versi contoh, tahap 5 menggantinya dengan Supabase.
 */
export interface PosServices {
  /** Null jika belum masuk. */
  getProfile(): Promise<Profile | null>;
  /** Melempar SignInError jika email atau kata sandi salah. */
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  getCatalog(): Promise<Catalog>;
  getSettings(): Promise<Settings>;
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
  resetDemoData(): Promise<void>;
  /** Dipanggil saat data berubah, termasuk dari tab lain. */
  subscribe(onChange: () => void): () => void;
}
