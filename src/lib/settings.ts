import type { Settings } from "@/types";
import type { FieldErrors } from "./menu";

/** Isi form pengaturan. Pajak null berarti kosong atau bukan angka yang sah. */
export type SettingsDraft = Omit<Settings, "taxPercent"> & {
  taxPercent: number | null;
};

/** "11,5" atau "11.5" -> 11.5. Paling banyak dua angka desimal. */
export function parsePercent(text: string): number | null {
  const normalized = text.trim().replace(",", ".");
  return /^\d{1,3}(\.\d{1,2})?$/.test(normalized) ? Number(normalized) : null;
}

export function validateSettings(draft: SettingsDraft): FieldErrors {
  const errors: FieldErrors = {};
  if (!draft.storeName.trim()) errors.storeName = "Isi nama toko dulu";
  if (draft.taxPercent === null) {
    errors.taxPercent = "Isi angka, misalnya 10 atau 11,5";
  } else if (draft.taxPercent < 0 || draft.taxPercent > 100) {
    errors.taxPercent = "Antara 0 dan 100";
  }
  return errors;
}
