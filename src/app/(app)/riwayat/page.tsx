import type { Metadata } from "next";
import { HistoryScreen } from "@/components/riwayat/history-screen";

export const metadata: Metadata = { title: "Riwayat" };

export default function RiwayatPage() {
  return <HistoryScreen />;
}
