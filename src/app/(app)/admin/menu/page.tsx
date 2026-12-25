import type { Metadata } from "next";
import { MenuAdminScreen } from "@/components/admin/menu/menu-admin-screen";

export const metadata: Metadata = { title: "Kelola menu" };

// AdminGate sengaja tidak merender halaman ini untuk kasir.
export const instant = false;

export default function MenuPage() {
  return <MenuAdminScreen />;
}
