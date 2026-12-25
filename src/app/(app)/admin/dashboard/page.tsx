import type { Metadata } from "next";
import { DashboardScreen } from "@/components/admin/dashboard/dashboard-screen";

export const metadata: Metadata = { title: "Dashboard" };

// AdminGate sengaja tidak merender halaman ini untuk kasir.
export const instant = false;

export default function DashboardPage() {
  return <DashboardScreen />;
}
