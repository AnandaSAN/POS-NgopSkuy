"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useDraft } from "@/components/kasir/draft-context";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import { LogoMark } from "./logo";
import { navItemsFor } from "./nav-items";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const { draft, reset } = useDraft();
  const { status, data: profile } = useService(services.getProfile);
  const [isConfirming, setIsConfirming] = useState(false);
  const items = navItemsFor(profile?.role ?? "kasir");
  const isSignedOut = status === "ready" && !profile;

  useEffect(() => {
    if (!isSignedOut) return;
    let isActive = true;
    // Diperiksa ulang karena Next.js bisa menampilkan lagi kerangka ini
    // dengan keadaan lama tepat setelah pengguna masuk.
    services.getProfile().then(
      (latest) => {
        if (!isActive || latest) return;
        reset();
        router.replace("/login");
      },
      () => {},
    );
    return () => {
      isActive = false;
    };
  }, [isSignedOut, reset, router]);

  async function signOut() {
    setIsConfirming(false);
    try {
      await services.signOut();
    } catch {
      toast("Gagal keluar. Coba lagi.", "error");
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

        {profile && (
          <div className="border-t border-line p-2 text-center">
            <p className="py-1 text-xs font-semibold break-words">
              {profile.name}
            </p>
            <Button
              variant="ghost"
              className="w-full gap-1.5 px-0 text-xs"
              onClick={() =>
                draft.lines.length > 0 ? setIsConfirming(true) : signOut()
              }
            >
              <LogOut aria-hidden className="size-4" />
              Keluar
            </Button>
          </div>
        )}
      </aside>

      {/* Saat memuat, halaman tetap dirender karena punya tampilan memuatnya. */}
      <main className="min-w-0 flex-1 overflow-y-auto">
        {!isSignedOut && children}
      </main>

      {isConfirming && (
        <Dialog
          open
          onClose={() => setIsConfirming(false)}
          title="Keluar sekarang?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setIsConfirming(false)}>
                Batal
              </Button>
              <Button variant="danger" onClick={signOut}>
                Keluar
              </Button>
            </>
          }
        >
          Pesanan di keranjang belum dibayar dan akan dihapus.
        </Dialog>
      )}
    </div>
  );
}
