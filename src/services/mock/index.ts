import { demoAccounts } from "@/lib/demo-accounts";
import { toDayKey } from "@/lib/format";
import { createId } from "@/lib/id";
import {
  markSoldOut,
  moveCategory,
  putCategory,
  putGroup,
  putProduct,
  removeGroup,
  validateCategory,
  validateGroup,
  validateProduct,
  type FieldErrors,
} from "@/lib/menu";
import { selectHistory, selectQueue } from "@/lib/orders";
import { summarizeSales } from "@/lib/sales";
import { validateSettings } from "@/lib/settings";
import {
  AdminError,
  OrderError,
  SignInError,
  type PosServices,
} from "@/services/contract";
import type { Catalog, Order, Role, Settings } from "@/types";
import { buildOrder, nextOrderNumber } from "./create-order";
import { seedCatalog, seedProfiles, seedSettings } from "./seed";
import { buildSeedOrders } from "./seed-orders";

interface MockState {
  /** Peran yang sedang masuk, null jika belum masuk. */
  role: Role | null;
  catalog: Catalog;
  settings: Settings;
  orders: Order[];
}

// Naikkan versinya jika bentuk MockState berubah.
const STORAGE_KEY = "ngopskuy:v6";
const listeners = new Set<() => void>();

function initialState(): MockState {
  return {
    role: null,
    catalog: seedCatalog,
    settings: seedSettings,
    orders: buildSeedOrders(seedCatalog, seedSettings, new Date()),
  };
}

function read(): MockState {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved) as MockState;
    } catch {
      // Data rusak, mulai lagi dari data contoh.
    }
  }
  // Langsung disimpan karena waktu transaksi contoh bergantung pada saat ini.
  const state = initialState();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  return state;
}

function today(): string {
  return toDayKey(new Date().toISOString());
}

function write(state: MockState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((notify) => notify());
}

/** Mengikuti peran dari login Supabase, sekaligus memberi tahu tab lain. */
export function setMockRole(role: Role | null) {
  const state = read();
  if (state.role !== role) write({ ...state, role });
}

function requireRole(state: MockState, allowed: Role[]) {
  if (!state.role) throw new AdminError("Sesi berakhir. Masuk lagi.");
  if (!allowed.includes(state.role)) {
    throw new AdminError("Hanya admin yang bisa mengubah ini.");
  }
}

function rejectInvalid(errors: FieldErrors) {
  const [error] = Object.values(errors);
  if (error) throw new AdminError(`${error}.`);
}

function editCatalog(
  allowed: Role[],
  change: (catalog: Catalog) => Catalog,
  validate?: (catalog: Catalog) => FieldErrors,
) {
  const state = read();
  requireRole(state, allowed);
  if (validate) rejectInvalid(validate(state.catalog));
  write({ ...state, catalog: change(state.catalog) });
}

export const mockServices: PosServices = {
  async getProfile() {
    const { role } = read();
    return role && seedProfiles[role];
  },
  async signIn(email, password) {
    const wanted = email.trim().toLowerCase();
    const role = (Object.keys(demoAccounts) as Role[]).find(
      (key) =>
        demoAccounts[key].email === wanted &&
        demoAccounts[key].password === password,
    );
    if (!role) throw new SignInError("Email atau kata sandi salah.");
    write({ ...read(), role });
  },
  async signOut() {
    write({ ...read(), role: null });
  },
  async getCatalog() {
    return read().catalog;
  },
  async getSettings() {
    return read().settings;
  },
  async saveSettings({ storeName, address, taxPercent }) {
    const state = read();
    requireRole(state, ["admin"]);
    const settings = {
      storeName: storeName.trim(),
      address: address.trim(),
      taxPercent,
    };
    rejectInvalid(validateSettings(settings));
    write({ ...state, settings });
  },
  async saveCategory(input) {
    editCatalog(
      ["admin"],
      (catalog) => putCategory(catalog, input),
      (catalog) => validateCategory(input, catalog),
    );
  },
  async moveCategory(categoryId, step) {
    editCatalog(["admin"], (catalog) =>
      moveCategory(catalog, categoryId, step),
    );
  },
  async saveProduct(input) {
    editCatalog(
      ["admin"],
      (catalog) => putProduct(catalog, input),
      (catalog) => validateProduct(input, catalog),
    );
  },
  async setSoldOut(productId, isSoldOut) {
    editCatalog(["kasir", "admin"], (catalog) =>
      markSoldOut(catalog, productId, isSoldOut),
    );
  },
  async saveModifierGroup(input) {
    editCatalog(
      ["admin"],
      (catalog) => putGroup(catalog, input),
      () => validateGroup(input),
    );
  },
  async deleteModifierGroup(groupId) {
    editCatalog(["admin"], (catalog) => removeGroup(catalog, groupId));
  },
  async createOrder(input) {
    const state = read();
    const existing = state.orders.find(
      (order) => order.idempotencyKey === input.idempotencyKey,
    );
    if (existing) return existing;

    if (!state.role) throw new OrderError("Sesi berakhir. Masuk lagi.");
    const now = new Date().toISOString();
    const order = buildOrder(input, state.catalog, state.settings, {
      createId,
      number: nextOrderNumber(state.orders, now),
      cashierId: seedProfiles[state.role].id,
      now,
    });
    write({ ...state, orders: [...state.orders, order] });
    return order;
  },
  async getQueue() {
    return selectQueue(read().orders, today());
  },
  async setOrderStatus(orderId, status) {
    const state = read();
    const statusChangedAt = new Date().toISOString();
    write({
      ...state,
      orders: state.orders.map((order) =>
        order.id === orderId && order.status !== status
          ? { ...order, status, statusChangedAt }
          : order,
      ),
    });
  },
  async getOrders(range) {
    const { role, orders } = read();
    if (!role) return [];
    return selectHistory(
      orders,
      role === "admin" ? range : { from: today(), to: today() },
    );
  },
  async getSalesSummary(range) {
    const { role, orders } = read();
    if (role !== "admin") throw new Error("Dashboard khusus admin.");
    return summarizeSales(orders, range, new Date().toISOString());
  },
  async resetDemoData() {
    write({ ...initialState(), role: read().role });
  },
  subscribe(onChange) {
    // Event "storage" hanya terkirim ke tab lain, jadi tab ini memakai listeners.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) onChange();
    };
    listeners.add(onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(onChange);
      window.removeEventListener("storage", onStorage);
    };
  },
};
