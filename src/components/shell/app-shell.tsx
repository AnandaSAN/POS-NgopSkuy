"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import type { Role } from "@/types";
import { LogoMark } from "./logo";
import { navItemsFor } from "./nav-items";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const toast = useToast();
  const { data: profile } = useService(services.getProfile);
  const items = navItemsFor(profile?.role ?? "kasir");

  async function changeRole(role: Role) {
    try {
      await services.switchDemoRole(role);
    } catch {
      toast("Peran gagal diganti. Coba lagi.", "error");
    }
  }

  return (
    <div className="flex h-dvh">
      <aside className="flex w-24 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface print:hidden">
        <Link
          href="/kasir"
          className="flex h-20 shrink-0 flex-col items-center justify-center gap-1 text-brand focus-visible:-outline-offset-4"
        >
          <LogoMark className="size-7" />
          <span className="text-sm leading-none font-extrabold tracking-tight">
            Ngopskuy
          </span>
        </Link>

        <nav aria-label="Utama" className="flex-1 p-2">
          <ul className="space-y-1">
            {items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-16 flex-col items-center justify-center gap-1 rounded-control text-xs font-semibold transition-colors",
                      active
                        ? "bg-brand text-white"
                        : "text-muted hover:bg-brand-soft hover:text-ink",
                    )}
                  >
                    <Icon aria-hidden className="size-5" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Pengganti login sampai halaman Login dibuat di tahap 2. */}
        <label className="border-t border-line p-2 text-center text-xs font-semibold text-muted">
          Peran demo
          <select
            value={profile?.role ?? "kasir"}
            disabled={!profile}
            onChange={(event) => changeRole(event.target.value as Role)}
            className="mt-1 h-11 w-full rounded-control border border-line-strong bg-surface px-1 text-sm text-ink"
          >
            <option value="kasir">Kasir</option>
            <option value="admin">Admin</option>
          </select>
        </label>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
