const TIME_ZONE = "Asia/Jakarta";

const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });
const date = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const time = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const percent = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat("id-ID", { notation: "compact" });
const shortDay = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
});
const month = new Intl.DateTimeFormat("id-ID", {
  timeZone: TIME_ZONE,
  month: "short",
  year: "numeric",
});
const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 27500 -> "Rp27.500" */
export function formatRupiah(amount: number): string {
  return `${amount < 0 ? "-" : ""}Rp${number.format(Math.abs(amount))}`;
}

/** 27500 -> "27.500", untuk isian yang sudah punya awalan Rp */
export function formatNumber(amount: number): string {
  return number.format(amount);
}

/** 11.5 -> "11,5%" */
export function formatPercent(value: number): string {
  return `${percent.format(value)}%`;
}

/** 1500000 -> "1,5 jt", untuk sumbu grafik */
export function formatCompact(amount: number): string {
  return compact.format(amount);
}

/** Mengambil angka dari isian, misalnya "27.500" -> 27500. Kosong -> null. */
export function parseDigits(text: string): number | null {
  const digits = text.replace(/\D/g, "").slice(0, 9);
  return digits ? Number(digits) : null;
}

export function formatDate(iso: string): string {
  return date.format(new Date(iso));
}

export function formatTime(iso: string): string {
  return time.format(new Date(iso));
}

/** Tanggal WIB sebagai "YYYY-MM-DD", untuk filter dan nomor pesanan harian. */
export function toDayKey(iso: string): string {
  return dayKey.format(new Date(iso));
}

/** "2026-12-25" -> "25 Des", "2026-12" -> "Des 2026" */
export function formatPeriodShort(key: string): string {
  const formatter = key.length === 7 ? month : shortDay;
  return formatter.format(new Date(key));
}

/** "2026-12-25" -> "25 Des 2026", "2026-12" -> "Des 2026" */
export function formatPeriod(key: string): string {
  return key.length === 7 ? formatPeriodShort(key) : formatDate(key);
}
