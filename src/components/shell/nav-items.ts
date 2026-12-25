import {
  ChartColumn,
  ClipboardList,
  Coffee,
  Receipt,
  Settings,
  ShoppingBasket,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/types";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  adminOnly: boolean;
}

const items: NavItem[] = [
  { href: "/kasir", label: "Kasir", icon: ShoppingBasket, adminOnly: false },
  { href: "/antrean", label: "Antrean", icon: Coffee, adminOnly: false },
  { href: "/riwayat", label: "Riwayat", icon: Receipt, adminOnly: false },
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: ChartColumn,
    adminOnly: true,
  },
  {
    href: "/admin/menu",
    label: "Menu",
    icon: ClipboardList,
    adminOnly: true,
  },
  {
    href: "/admin/pengaturan",
    label: "Pengaturan",
    icon: Settings,
    adminOnly: true,
  },
];

export function navItemsFor(role: Role): NavItem[] {
  return items.filter((item) => !item.adminOnly || role === "admin");
}
