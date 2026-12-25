import type { Role } from "@/types";

/** Akun demo yang sengaja terbuka untuk penilai, lihat PRD bagian Halaman. */
export const demoAccounts: Record<Role, { email: string; password: string }> = {
  kasir: { email: "kasir@ngopskuy.test", password: "demo-kasir" },
  admin: { email: "admin@ngopskuy.test", password: "demo-admin" },
};
