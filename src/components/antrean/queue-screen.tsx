"use client";

import { Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, LoadError } from "@/components/ui/load-state";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { formatTime } from "@/lib/format";
import { customerLabel } from "@/lib/orders";
import { useNow } from "@/lib/use-now";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import type { Order, OrderStatus } from "@/types";

/** Lewat dari ini, waktu tunggu diberi warna peringatan. */
const LATE_MINUTES = 10;

const columns: {
  status: OrderStatus;
  title: string;
  empty: string;
  marker: string;
}[] = [
  {
    status: "baru",
    title: "Baru",
    empty: "Belum ada pesanan baru",
    marker: "bg-baru-soft text-baru",
  },
  {
    status: "diproses",
    title: "Diproses",
    empty: "Tidak ada yang sedang dibuat",
    marker: "bg-diproses-soft text-diproses",
  },
  {
    status: "selesai",
    title: "Selesai",
    empty: "Belum ada yang selesai hari ini",
    marker: "bg-selesai-soft text-selesai",
  },
];

export function QueueScreen() {
  const queue = useService(services.getQueue);
  const toast = useToast();

  async function move(order: Order, status: OrderStatus) {
    try {
      await services.setOrderStatus(order.id, status);
    } catch {
      toast(`Status pesanan ${order.number} gagal diubah. Coba lagi.`, "error");
    }
  }

  const error = queue.status === "error" && (
    <LoadError
      subject="Antrean"
      isStale={queue.data !== null}
      onRetry={queue.retry}
      className="mx-4 mt-4"
    />
  );
  if (error && !queue.data) return error;
  return (
    <div className="flex h-full flex-col">
      <h1 className="sr-only">Antrean</h1>
      {error}
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-3 p-4">
        {columns.map(({ status, title, empty, marker }) => {
          const orders = queue.data?.[status];
          return (
            <section
              key={status}
              aria-label={title}
              className="flex min-h-0 min-w-0 flex-col"
            >
              <h2
                className={cn(
                  "flex items-center justify-between rounded-control px-4 py-2.5 text-lg font-bold",
                  marker,
                )}
              >
                {title}
                <span aria-live="polite" className="tabular-nums">
                  {orders?.length ?? ""}
                </span>
              </h2>
              <ul className="mt-3 flex-1 space-y-3 overflow-y-auto pb-2">
                {orders?.map((order) => (
                  <li key={order.id}>
                    {status === "selesai" ? (
                      <FinishedCard
                        order={order}
                        onUndo={() => move(order, "diproses")}
                      />
                    ) : (
                      <OrderCard order={order} onMove={move} />
                    )}
                  </li>
                ))}
                {orders?.length === 0 && (
                  <li className="px-4 py-10 text-center text-muted">{empty}</li>
                )}
                {!orders && (
                  <li className="px-4 py-10 text-center">
                    <Loading />
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function OrderCard({
  order,
  onMove,
}: {
  order: Order;
  onMove: (order: Order, status: OrderStatus) => void;
}) {
  const isNew = order.status === "baru";
  return (
    <article className="rounded-panel border border-line bg-surface">
      <header className="flex items-start justify-between gap-3 px-4 pt-3">
        <div className="min-w-0">
          <h3 className="text-3xl leading-none font-extrabold tabular-nums">
            {order.number}
          </h3>
          <p className="mt-1.5 font-semibold break-words">
            {customerLabel(order)}
          </p>
        </div>
        <WaitingTime since={order.createdAt} />
      </header>

      <ul className="mt-3 divide-y divide-line border-t border-line px-4">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-3 py-2.5">
            <span className="text-xl leading-tight font-extrabold tabular-nums">
              {item.quantity}x
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-lg leading-tight font-bold">{item.name}</p>
              {item.modifiers.length > 0 && (
                <p className="mt-0.5">
                  {item.modifiers.map((m) => m.name).join(", ")}
                </p>
              )}
              {item.note && (
                <p className="mt-1.5 rounded-lg border-2 border-ink px-2.5 py-1 font-bold break-words">
                  {item.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <div className="flex gap-2 p-3 pt-1">
        {!isNew && (
          <Button
            variant="secondary"
            className="size-14 px-0"
            aria-label={`Kembalikan pesanan ${order.number} ke Baru`}
            onClick={() => onMove(order, "baru")}
          >
            <Undo2 aria-hidden className="size-5" />
          </Button>
        )}
        <Button
          size="lg"
          className="flex-1"
          aria-label={
            isNew
              ? `Mulai pesanan ${order.number}`
              : `Selesaikan pesanan ${order.number}`
          }
          onClick={() => onMove(order, isNew ? "diproses" : "selesai")}
        >
          {isNew ? "Mulai" : "Selesai"}
        </Button>
      </div>
    </article>
  );
}

function WaitingTime({ since }: { since: string }) {
  const now = useNow();
  if (now === null) return null;
  const minutes = Math.max(0, Math.floor((now - Date.parse(since)) / 60_000));
  const label =
    minutes < 1
      ? "Baru saja"
      : minutes < 60
        ? `${minutes} menit`
        : minutes < 24 * 60
          ? `${Math.floor(minutes / 60)} jam`
          : `${Math.floor(minutes / (24 * 60))} hari`;
  return (
    <p
      className={cn(
        "shrink-0 font-semibold tabular-nums",
        minutes >= LATE_MINUTES ? "text-danger" : "text-muted",
      )}
    >
      {label}
    </p>
  );
}

function FinishedCard({
  order,
  onUndo,
}: {
  order: Order;
  onUndo: () => void;
}) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <article className="flex items-center gap-3 rounded-panel border border-line bg-surface py-2 pr-2 pl-4">
      <h3 className="text-xl font-extrabold tabular-nums">{order.number}</h3>
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-semibold">{customerLabel(order)}</p>
        <p className="text-muted">
          {count} item, {formatTime(order.statusChangedAt)}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Kembalikan pesanan ${order.number} ke Diproses`}
        onClick={onUndo}
      >
        <Undo2 aria-hidden className="size-5" />
      </Button>
    </article>
  );
}
