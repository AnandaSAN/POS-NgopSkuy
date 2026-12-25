import type {
  Catalog,
  Discount,
  Order,
  OrderType,
  PaymentMethod,
  Profile,
  Role,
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

/**
 * Satu-satunya jalan halaman mengambil dan mengubah data.
 * Tahap 0-3 memakai versi contoh, tahap 5 menggantinya dengan Supabase.
 */
export interface PosServices {
  getProfile(): Promise<Profile>;
  /** Pengganti login selama tahap tampilan. */
  switchDemoRole(role: Role): Promise<void>;
  getCatalog(): Promise<Catalog>;
  getSettings(): Promise<Settings>;
  /**
   * Menyimpan pesanan lunas. Kunci yang sama selalu mengembalikan pesanan
   * yang sama, jadi aman dipanggil dua kali.
   */
  createOrder(input: NewOrder): Promise<Order>;
  resetDemoData(): Promise<void>;
  /** Dipanggil saat data berubah, termasuk dari tab lain. */
  subscribe(onChange: () => void): () => void;
}
