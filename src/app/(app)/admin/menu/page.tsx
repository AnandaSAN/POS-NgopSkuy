import type { Metadata } from "next";
import { UpcomingPage } from "@/components/shell/upcoming-page";

export const metadata: Metadata = { title: "Kelola menu" };

// AdminGate sengaja tidak merender halaman ini untuk kasir.
export const instant = false;

export default function MenuPage() {
  return (
    <UpcomingPage title="Kelola menu" stage={3}>
      Atur kategori, produk, dan varian.
    </UpcomingPage>
  );
}
