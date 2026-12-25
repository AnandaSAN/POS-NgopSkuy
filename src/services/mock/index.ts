import type { PosServices } from "@/services/contract";
import { createId } from "@/lib/id";
import type { Catalog, Order, Role, Settings } from "@/types";
import { buildOrder, nextOrderNumber } from "./create-order";
import { demoProfiles, seedCatalog, seedSettings } from "./seed";

interface MockState {
  role: Role;
  catalog: Catalog;
  settings: Settings;
  orders: Order[];
}

// Naikkan versinya jika bentuk MockState berubah.
const STORAGE_KEY = "ngopskuy:v4";
const listeners = new Set<() => void>();

function initialState(): MockState {
  return {
    role: "kasir",
    catalog: seedCatalog,
    settings: seedSettings,
    orders: [],
  };
}

function read(): MockState {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) return initialState();
  try {
    return JSON.parse(saved) as MockState;
  } catch {
    return initialState();
  }
}

function write(state: MockState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((notify) => notify());
}

export const mockServices: PosServices = {
  async getProfile() {
    return demoProfiles[read().role];
  },
  async switchDemoRole(role) {
    write({ ...read(), role });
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

    const now = new Date().toISOString();
    const order = buildOrder(input, state.catalog, state.settings, {
      createId,
      number: nextOrderNumber(state.orders, now),
      cashierId: demoProfiles[state.role].id,
      now,
    });
    write({ ...state, orders: [...state.orders, order] });
    return order;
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
