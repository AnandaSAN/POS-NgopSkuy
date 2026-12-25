import type { Metadata } from "next";
import { KasirScreen } from "@/components/kasir/kasir-screen";

export const metadata: Metadata = { title: "Kasir" };

export default function KasirPage() {
  return <KasirScreen />;
}
