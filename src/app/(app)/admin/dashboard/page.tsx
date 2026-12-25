import type { Metadata } from "next";
import { UpcomingPage } from "@/components/shell/upcoming-page";

export const metadata: Metadata = { title: "Dashboard" };

// AdminGate sengaja tidak merender halaman ini untuk kasir.
export const instant = false;

export default function DashboardPage() {
  return (
    <UpcomingPage title="Dashboard" stage={3}>
      Omzet, jumlah transaksi, menu terlaris, dan metode bayar.
    </UpcomingPage>
  );
}
