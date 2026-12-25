import type { Metadata } from "next";
import { QueueScreen } from "@/components/antrean/queue-screen";

export const metadata: Metadata = { title: "Antrean" };

export default function AntreanPage() {
  return <QueueScreen />;
}
