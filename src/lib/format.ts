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
