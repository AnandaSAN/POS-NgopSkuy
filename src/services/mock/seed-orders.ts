import { resolveLines } from "@/lib/cart";
import { toDayKey } from "@/lib/format";
import { groupsFor, toModifierIds, type Selection } from "@/lib/modifiers";
import { calculateTotals, suggestCash } from "@/lib/pricing";
import type { NewOrder } from "@/services/contract";
import type { Catalog, Discount, Order, Settings } from "@/types";
import { buildOrder } from "./create-order";

const DAYS = 14;
const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
/** Umur pesanan yang masih di antrean, dalam menit. */
const OPEN_ORDERS = [
  { age: 9, status: "diproses" },
  { age: 5, status: "baru" },
  { age: 2, status: "baru" },
] as const;
const NAMES = ["Budi", "Sari", "Dewi", "Rizky", "Putri", "Agus", "", "", ""];

/** Acak dengan hasil yang selalu sama, agar data contoh bisa diuji. */
function createRandom(seed: number) {
  let state = seed;
  return (max: number) => {
    state = (state * 48271) % 2147483647;
    return state % max;
  };
}

/** Transaksi dua minggu terakhir, ditambah tiga pesanan yang masih berjalan. */
export function buildSeedOrders(
  catalog: Catalog,
  settings: Settings,
  now: Date,
): Order[] {
  const random = createRandom(20261225);
  const pick = <T>(list: readonly T[]) => list[random(list.length)];
  const available = catalog.products.filter((p) => p.isActive && !p.isSoldOut);

  function randomInput(): Omit<NewOrder, "expectedTotal" | "payment"> {
    const items = Array.from({ length: 1 + random(3) }, () => {
      const product = pick(available);
      const groups = groupsFor(product, catalog);
      const selection: Selection = {};
      for (const group of groups) {
        const wanted = group.isRequired || random(3) === 0;
        selection[group.id] = wanted ? [pick(group.modifiers).id] : [];
      }
      return {
        productId: product.id,
        modifierIds: toModifierIds(groups, selection),
        quantity: 1 + (random(4) === 0 ? 1 : 0),
        note: random(8) === 0 ? "Jangan terlalu manis" : "",
      };
    });
    const isDineIn = random(5) < 2;
    const discount: Discount | null =
      random(8) === 0 ? { type: "percent", value: 10 } : null;
    return {
      idempotencyKey: "",
      type: isDineIn ? "dine_in" : "takeaway",
      tableNumber: isDineIn ? String(1 + random(12)) : "",
      customerName: isDineIn ? "" : pick(NAMES),
      items,
      discount,
    };
  }

  // Jam buka 08.00-21.00 WIB. Tengah malam WIB = 17.00 UTC hari sebelumnya.
  const midnight = Date.parse(`${toDayKey(now.toISOString())}T00:00:00+07:00`);
  const cutoff = now.getTime() - 15 * MINUTE_MS;
  const times: number[] = [];
  for (let day = DAYS - 1; day >= 0; day--) {
    const count = 8 + random(8);
    for (let i = 0; i < count; i++) {
      times.push(
        midnight - day * DAY_MS + (8 * 60 + random(13 * 60)) * MINUTE_MS,
      );
    }
  }
  const schedule = [
    ...times
      .filter((time) => time <= cutoff)
      .map((time) => ({ time, status: "selesai" as const })),
    ...OPEN_ORDERS.map(({ age, status }) => ({
      time: now.getTime() - age * MINUTE_MS,
      status,
    })),
  ].sort((a, b) => a.time - b.time);

  const perDay = new Map<string, number>();
  return schedule.map(({ time, status }, index) => {
    const createdAt = new Date(time).toISOString();
    const day = toDayKey(createdAt);
    const number = (perDay.get(day) ?? 0) + 1;
    perDay.set(day, number);

    const input = randomInput();
    const lines = resolveLines(
      input.items.map((item, i) => ({ ...item, id: String(i) })),
      catalog,
    );
    const { total } = calculateTotals(
      lines,
      input.discount,
      settings.taxPercent,
    );
    const isCash = random(5) < 3;
    let itemCount = 0;
    const order = buildOrder(
      {
        ...input,
        idempotencyKey: `contoh-${index}`,
        expectedTotal: total,
        payment: {
          method: isCash ? "tunai" : "qris",
          received: pick([total, ...suggestCash(total)]),
        },
      },
      catalog,
      settings,
      {
        createId: () => `contoh-${index}-${itemCount++}`,
        number: String(number).padStart(3, "0"),
        cashierId: "demo-kasir",
        now: createdAt,
      },
    );
    return {
      ...order,
      status,
      statusChangedAt:
        status === "baru"
          ? createdAt
          : new Date(time + (3 + random(8)) * MINUTE_MS).toISOString(),
    };
  });
}
