import type { Metadata } from "next";
import { UpcomingPage } from "@/components/shell/upcoming-page";

export const metadata: Metadata = { title: "Riwayat" };

export default function RiwayatPage() {
  return (
    <UpcomingPage title="Riwayat" stage={2}>
      Cari transaksi menurut tanggal atau nomor pesanan.
    </UpcomingPage>
  );
}
