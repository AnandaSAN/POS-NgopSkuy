import type { Metadata } from "next";
import { UpcomingPage } from "@/components/shell/upcoming-page";

export const metadata: Metadata = { title: "Antrean" };

export default function AntreanPage() {
  return (
    <UpcomingPage title="Antrean" stage={2}>
      Pesanan lunas dalam kolom Baru, Diproses, dan Selesai.
    </UpcomingPage>
  );
}
