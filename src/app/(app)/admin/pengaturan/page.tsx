import type { Metadata } from "next";
import { SettingsScreen } from "@/components/admin/settings/settings-screen";

export const metadata: Metadata = { title: "Pengaturan" };

// AdminGate sengaja tidak merender halaman ini untuk kasir.
export const instant = false;

export default function PengaturanPage() {
  return <SettingsScreen />;
}
