import { cn } from "@/lib/cn";
import type { OrderStatus } from "@/types";

const tones = {
  neutral: "bg-canvas text-ink",
  danger: "bg-danger-soft text-danger",
  baru: "bg-baru-soft text-baru",
  diproses: "bg-diproses-soft text-diproses",
  selesai: "bg-selesai-soft text-selesai",
};

const statusLabels: Record<OrderStatus, string> = {
  baru: "Baru",
  diproses: "Diproses",
  selesai: "Selesai",
};

export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: keyof typeof tones;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-sm font-semibold",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={status}>{statusLabels[status]}</Badge>;
}
