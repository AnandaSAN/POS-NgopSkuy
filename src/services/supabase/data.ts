import type { SupabaseClient } from "@supabase/supabase-js";
import { createId } from "@/lib/id";
import { fillPeriods, periodUnit, type SalesSummary } from "@/lib/sales";
import {
  AdminError,
  OrderError,
  type PosServices,
} from "@/services/contract";
import type { Settings } from "@/types";

type DataServices = Omit<
  PosServices,
  "getProfile" | "signIn" | "signOut" | "subscribe"
>;

const PHOTO_BUCKET = "menu";
/** Kesalahan yang ditulis sendiri di fungsi database, lihat supabase/migrations. */
const RAISED = "P0001";
const UNIQUE_VIOLATION = "23505";

/** `onChange` dipanggil setelah perangkat ini berhasil mengubah data. */
export function createDataServices(
  getClient: () => SupabaseClient,
  onChange: () => void,
): DataServices {
  async function call<T>(
    name: string,
    args: Record<string, unknown> = {},
    ErrorType: new (message: string) => Error = AdminError,
  ): Promise<T> {
    const { data, error } = await getClient().rpc(name, args);
    if (!error) return data as T;
    if (error.code === RAISED) throw new ErrorType(error.message);
    if (error.code === UNIQUE_VIOLATION) {
      throw new ErrorType("Nama ini sudah dipakai.");
    }
    throw error;
  }

  async function change<T>(
    name: string,
    args: Record<string, unknown>,
    ErrorType?: new (message: string) => Error,
  ): Promise<T> {
    const result = await call<T>(name, args, ErrorType);
    onChange();
    return result;
  }

  /** Foto unggahan tidak bisa dihapus dari fungsi database. */
  async function removeAllPhotos() {
    const bucket = getClient().storage.from(PHOTO_BUCKET);
    const { data } = await bucket.list("", { limit: 1000 });
    if (data?.length) await bucket.remove(data.map((file) => file.name));
  }

  /** Gagal menghapus hanya menyisakan file, jadi tidak perlu diberitahukan. */
  async function removePhoto(url: string) {
    const marker = `/object/public/${PHOTO_BUCKET}/`;
    const start = url.indexOf(marker);
    if (start < 0) return; // Foto contoh dari folder public.
    await getClient()
      .storage.from(PHOTO_BUCKET)
      .remove([url.slice(start + marker.length)]);
  }

  return {
    getCatalog: () => call("get_catalog"),
    async getSettings() {
      const { data, error } = await getClient()
        .from("settings")
        .select("storeName:store_name, address, taxPercent:tax_percent")
        .single<Settings>();
      if (error) throw error;
      return data;
    },
    saveSettings: (settings) => change("save_settings", { p_input: settings }),
    saveCategory: (input) => change("save_category", { p_input: input }),
    moveCategory: (categoryId, step) =>
      change("move_category", { p_id: categoryId, p_step: step }),
    async uploadPhoto(photo) {
      const path = `${createId()}.jpg`;
      const bucket = getClient().storage.from(PHOTO_BUCKET);
      const { error } = await bucket.upload(path, photo, {
        contentType: "image/jpeg",
        // Setiap foto punya nama baru, jadi boleh disimpan browser setahun.
        cacheControl: "31536000",
      });
      if (error) throw new AdminError("Foto gagal diunggah. Coba lagi.");
      return bucket.getPublicUrl(path).data.publicUrl;
    },
    async saveProduct(input) {
      const replaced = await change<string | null>("save_product", {
        p_input: input,
      });
      if (replaced) void removePhoto(replaced).catch(() => {});
    },
    setSoldOut: (productId, isSoldOut) =>
      change("set_sold_out", {
        p_product_id: productId,
        p_is_sold_out: isSoldOut,
      }),
    saveModifierGroup: (input) =>
      change("save_modifier_group", { p_input: input }),
    deleteModifierGroup: (groupId) =>
      change("delete_modifier_group", { p_id: groupId }),
    createOrder: (input) =>
      change("create_order", { p_input: input }, OrderError),
    getQueue: () => call("get_queue"),
    setOrderStatus: (orderId, status) =>
      change("set_order_status", { p_order_id: orderId, p_status: status }),
    async getOrders({ from, to }) {
      // Rentang yang masih diisi, pesan kesalahannya tampil di isian tanggal.
      if (!from || !to || from > to) return [];
      return call("get_orders", { p_from: from, p_to: to });
    },
    async getSalesSummary(range) {
      const summary = await call<SalesSummary>("get_sales_summary", {
        p_from: range.from,
        p_to: range.to,
        p_unit: periodUnit(range),
      });
      return { ...summary, periods: fillPeriods(range, summary.periods) };
    },
    async resetDemoData() {
      await change("reset_demo_data", {});
      void removeAllPhotos().catch(() => {});
    },
  };
}
