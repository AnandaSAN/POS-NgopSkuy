import type { Metadata } from "next";
import { UpcomingPage } from "@/components/shell/upcoming-page";

export const metadata: Metadata = { title: "Pengaturan" };

// AdminGate sengaja tidak merender halaman ini untuk kasir.
export const instant = false;

export default function PengaturanPage() {
  return (
    <UpcomingPage title="Pengaturan" stage={3}>
      Atur nama toko, alamat, dan persentase pajak.
    </UpcomingPage>
  );
}
