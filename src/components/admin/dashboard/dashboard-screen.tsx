"use client";

import { ArrowDown, ArrowUp, Banknote, QrCode } from "lucide-react";
import { useCallback, useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { paymentLabels } from "@/components/receipt/receipt";
import { Button } from "@/components/ui/button";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Loading, LoadError } from "@/components/ui/load-state";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/cn";
import { formatNumber, formatRupiah, toDayKey } from "@/lib/format";
import type { DayRange } from "@/lib/orders";
import {
  addDays,
  changePercent,
  countDays,
  type SalesSummary,
} from "@/lib/sales";
import { useNow } from "@/lib/use-now";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import { RevenueChart } from "./revenue-chart";

const presets = [
  { value: "1", label: "Hari ini" },
  { value: "7", label: "7 hari" },
  { value: "30", label: "30 hari" },
];

/** Yang tampil sebelum daftar menu terlaris dibuka penuh. */
const TOP_SHORT = 5;
const paymentIcons = { tunai: Banknote, qris: QrCode };

export function DashboardScreen() {
  const now = useNow();
  return (
    <div className="p-6">
      {now === null ? (
        <>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <Loading className="mt-4" />
        </>
      ) : (
        <Dashboard today={toDayKey(new Date(now).toISOString())} />
      )}
    </div>
  );
}

function Dashboard({ today }: { today: string }) {
  const [days, setDays] = useState("7");
  // Terisi jika tanggal diatur sendiri, menggantikan pilihan cepat.
  const [custom, setCustom] = useState<DayRange | null>(null);
  const { from, to } = custom ?? {
    from: addDays(today, 1 - Number(days)),
    to: today,
  };
  const summary = useService(
    useCallback(() => services.getSalesSummary({ from, to }), [from, to]),
  );

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl leading-11 font-bold">Dashboard</h1>
        <div className="w-64">
          <Segmented
            label="Rentang cepat"
            className="border border-line bg-surface p-0.5"
            value={custom ? "" : days}
            options={presets}
            onChange={(next) => {
              setDays(next);
              setCustom(null);
            }}
          />
        </div>
        <DateRangePicker
          value={{ from, to }}
          max={today}
          onChange={setCustom}
        />
      </div>
      {summary.status === "error" && (
        <LoadError
          subject="Ringkasan"
          isStale={summary.data !== null}
          onRetry={summary.retry}
          className="mb-4"
        />
      )}
      {summary.status === "loading" && (
        <Loading>Memuat ringkasan...</Loading>
      )}
      {summary.data && (
        <Summary
          summary={summary.data}
          comparison={comparisonLabel({ from, to }, today)}
        />
      )}
    </>
  );
}

function comparisonLabel(range: DayRange, today: string): string {
  const days = countDays(range);
  if (days > 1) return `dari ${days} hari sebelumnya`;
  return range.to === today
    ? "dari kemarin di jam yang sama"
    : "dari sehari sebelumnya";
}

function chartTitle(key: string): string {
  if (key.includes("T")) return "Omzet per jam";
  return key.length === 7 ? "Omzet per bulan" : "Omzet per hari";
}

function Summary({
  summary,
  comparison,
}: {
  summary: SalesSummary;
  comparison: string;
}) {
  const { revenue, count, previous, periods, topProducts, payments } = summary;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[1.35fr_1fr_1.5fr]">
        <Panel title="Omzet" note="setelah diskon, tanpa pajak">
          <p className="text-4xl leading-tight font-extrabold tracking-tight">
            {formatRupiah(revenue)}
          </p>
          <Change
            current={revenue}
            previous={previous?.revenue}
            comparison={comparison}
          />
        </Panel>
        <Panel title="Jumlah transaksi">
          <p className="text-4xl leading-tight font-extrabold tracking-tight">
            {formatNumber(count)}
          </p>
          <Change
            current={count}
            previous={previous?.count}
            comparison={comparison}
          />
        </Panel>
        <Panel title="Metode bayar" className="col-span-2 lg:col-span-1">
          <ul className="grid grid-cols-2 gap-5">
            {payments.map((payment) => (
              <PaymentShare
                key={payment.method}
                payment={payment}
                share={revenue > 0 ? payment.revenue / revenue : 0}
              />
            ))}
          </ul>
        </Panel>
      </div>

      {count === 0 ? (
        <p className="rounded-panel border border-line bg-surface px-4 py-20 text-center text-muted">
          Belum ada transaksi di rentang tanggal ini
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
          <Panel title={chartTitle(periods[0].key)}>
            <RevenueChart key={periods[0].key} periods={periods} />
          </Panel>
          <TopProducts products={topProducts} />
        </div>
      )}
    </div>
  );
}

function Panel({
  title,
  note,
  className,
  children,
}: {
  title: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-panel border border-line bg-surface p-5",
        className,
      )}
    >
      <h2 className="mb-2 font-bold">
        {title}
        {note && (
          <span className="text-sm font-normal text-muted"> ({note})</span>
        )}
      </h2>
      {children}
    </section>
  );
}

function Change({
  current,
  previous,
  comparison,
}: {
  current: number;
  previous?: number;
  comparison: string;
}) {
  const percent =
    previous === undefined ? null : changePercent(current, previous);
  if (percent === null) return null;
  const Icon = percent < 0 ? ArrowDown : ArrowUp;
  return (
    <p className="text-sm">
      {percent === 0 ? (
        <span className="font-bold">Tetap</span>
      ) : (
        <span className="font-bold whitespace-nowrap">
          <Icon
            aria-hidden
            className={cn(
              "mr-0.5 inline size-4 align-[-3px]",
              percent < 0 ? "text-danger" : "text-brand",
            )}
          />
          {percent < 0 ? "Turun" : "Naik"} {formatNumber(Math.abs(percent))}%
        </span>
      )}{" "}
      <span className="text-muted">{comparison}</span>
    </p>
  );
}

function PaymentShare({
  payment,
  share,
}: {
  payment: SalesSummary["payments"][number];
  /** Bagian dari omzet, 0 sampai 1. */
  share: number;
}) {
  const Icon = paymentIcons[payment.method];
  return (
    <li>
      <p className="flex items-center gap-2 font-semibold">
        <Icon aria-hidden className="size-5 text-brand" />
        {paymentLabels[payment.method]}
        <span className="ml-auto tabular-nums">
          {Math.round(share * 100)}%
        </span>
      </p>
      <Bar share={share} className="my-2" />
      <p className="text-sm tabular-nums">{formatRupiah(payment.revenue)}</p>
      <p className="text-sm text-muted">
        {formatNumber(payment.count)} transaksi
      </p>
    </li>
  );
}

function Bar({ share, className }: { share: number; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("h-2 rounded-r bg-brand-soft", className)}
    >
      <div
        className="h-full rounded-r bg-brand"
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}

function TopProducts({ products }: { products: SalesSummary["topProducts"] }) {
  const catalog = useService(services.getCatalog);
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? products : products.slice(0, TOP_SHORT);
  // Pesanan hanya menyimpan nama, jadi menu yang berganti nama tanpa foto.
  const photoOf = (name: string) =>
    catalog.data?.products.find((p) => p.name === name)?.photoUrl ?? null;

  return (
    <Panel title="Menu terlaris" note="jumlah terjual">
      <ol className="space-y-3">
        {shown.map(({ name, quantity }, index) => (
          <li key={name} className="flex items-center gap-3">
            <span className="w-5 shrink-0 text-center font-bold tabular-nums">
              {index + 1}
            </span>
            <span className="relative block h-10 w-14 shrink-0 overflow-hidden rounded-lg">
              <ProductPhoto src={photoOf(name)} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex justify-between gap-3 text-sm font-semibold">
                <span className="min-w-0">{name}</span>
                <span className="tabular-nums">{formatNumber(quantity)}</span>
              </p>
              <Bar
                share={quantity / products[0].quantity}
                className="mt-1.5"
              />
            </div>
          </li>
        ))}
      </ol>
      {products.length > TOP_SHORT && (
        <Button
          variant="ghost"
          className="mt-2 -mb-2 -ml-4"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll
            ? `Tampilkan ${TOP_SHORT} saja`
            : `Lihat ${products.length} teratas`}
        </Button>
      )}
    </Panel>
  );
}
