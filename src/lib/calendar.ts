import type { DayRange } from "./orders";

/** Rentang yang sedang dipilih. `to` kosong selama baru satu tanggal diketuk. */
export interface PendingRange {
  from: string;
  to: string | null;
}

/** "2026-12" digeser sejumlah bulan. */
export function addMonths(month: string, amount: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + amount, 1))
    .toISOString()
    .slice(0, 7);
}

/** Tanggal dalam sebulan, diawali null sampai harinya pas (Minggu di kiri). */
export function monthGrid(month: string): (string | null)[] {
  const [year, number] = month.split("-").map(Number);
  const offset = new Date(Date.UTC(year, number - 1, 1)).getUTCDay();
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return [
    ...Array<null>(offset).fill(null),
    ...Array.from(
      { length },
      (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
    ),
  ];
}

/**
 * Ketukan pertama memulai rentang, ketukan kedua menutupnya. Tanggal yang
 * lebih awal dari ketukan pertama memulai rentang baru.
 */
export function pickDay(current: PendingRange, day: string): PendingRange {
  return current.to !== null || day < current.from
    ? { from: day, to: null }
    : { from: current.from, to: day };
}

/** Satu tanggal saja berarti rentang satu hari. */
export function completeRange({ from, to }: PendingRange): DayRange {
  return { from, to: to ?? from };
}
