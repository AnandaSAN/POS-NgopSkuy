import { DraftProvider } from "@/components/kasir/draft-context";
import { AppShell } from "@/components/shell/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <DraftProvider>
      <AppShell>{children}</AppShell>
    </DraftProvider>
  );
}
