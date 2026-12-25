import { demoAccounts } from "@/lib/demo-accounts";
import { toDayKey } from "@/lib/format";
import { createId } from "@/lib/id";
import { selectHistory, selectQueue } from "@/lib/orders";
import { OrderError, SignInError, type PosServices } from "@/services/contract";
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
const STORAGE_KEY = "ngopskuy:v5";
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
