import type { Metadata } from "next";
import { ComponentShowcase } from "./showcase";

export const metadata: Metadata = { title: "Komponen dasar" };

export default function ComponentsPage() {
  return <ComponentShowcase />;
}
