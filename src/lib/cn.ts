import { twMerge } from "tailwind-merge";

/** Menggabungkan kelas. Jika bertabrakan, kelas terakhir yang berlaku. */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return twMerge(parts);
}
