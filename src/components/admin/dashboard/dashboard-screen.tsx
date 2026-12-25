"use client";

import { useCallback, useState } from "react";
import { paymentLabels } from "@/components/receipt/receipt";
import { Field } from "@/components/ui/field";
import { Loading, LoadError } from "@/components/ui/load-state";
import { Segmented } from "@/components/ui/segmented";
import { formatNumber, formatRupiah, toDayKey } from "@/lib/format";
import type { DayRange } from "@/lib/orders";
import { addDays, type SalesSummary } from "@/lib/sales";
import { useNow } from "@/lib/use-now";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import { RevenueChart } from "./revenue-chart";

const presets = [
  { value: "1", label: "Hari ini" },
  { value: "7", label: "7 hari" },
  { value: "30", label: "30 hari" },
];

export function DashboardScreen() {
  const now = useNow();
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {now === null ? (
        <Loading className="mt-4" />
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

  const rangeError =
    !from || !to
      ? "Isi kedua tanggal"
      : from > to
        ? "Harus setelah tanggal awal"
        : undefined;
  const isValid = !rangeError;
  const summary = useService(
    useCallback(
      async () => (isValid ? services.getSalesSummary({ from, to }) : null),
      [isValid, from, to],
    ),
  );

  return (
    <>
      <div className="mt-5 mb-4 flex flex-wrap items-start gap-4">
        <div className="mt-6.5 w-72 rounded-control border border-line">
          <Segmented
            label="Rentang cepat"
            value={custom ? "" : days}
            options={presets}
            onChange={(next) => {
              setDays(next);
              setCustom(null);
            }}
          />
        </div>
        <Field
          label="Dari tanggal"
          type="date"
          max={today}
          className="w-44"
          value={from}
          onChange={(event) => setCustom({ from: event.target.value, to })}
        />
        <Field
          label="Sampai tanggal"
          type="date"
          max={today}
          className="w-44"
          value={to}
          error={rangeError}
          onChange={(event) => setCustom({ from, to: event.target.value })}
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
      {rangeError ? (
        <p className="text-muted">Perbaiki rentang tanggal dulu</p>
      ) : (
        summary.data && <Summary summary={summary.data} />
      )}
    </>
  );
}

function Summary({ summary }: { summary: SalesSummary }) {
  const { revenue, count, periods, topProducts, payments } = summary;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Panel title="Omzet">
          <p className="text-4xl font-extrabold tracking-tight">
            {formatRupiah(revenue)}
          </p>
          <p className="mt-1 text-sm text-muted">
            Setelah diskon, belum termasuk pajak
          </p>
        </Panel>
        <Panel title="Jumlah transaksi">
          <p className="text-4xl font-extrabold tracking-tight">
            {formatNumber(count)}
          </p>
        </Panel>
      </div>

      {count === 0 ? (
        <p className="rounded-panel border border-line bg-surface px-4 py-10 text-center text-muted">
          Belum ada transaksi di rentang tanggal ini
        </p>
      ) : (
        <>
          {periods.length > 1 && (
            <Panel
              title={
                periods[0].key.length === 7
                  ? "Omzet per bulan"
                  : "Omzet per hari"
              }
            >
              <RevenueChart key={periods[0].key} periods={periods} />
            </Panel>
          )}
          <div className="grid grid-cols-2 items-start gap-4">
            <Panel title="Menu terlaris">
              <ol className="space-y-3">
                {topProducts.map(({ name, quantity }) => (
                  <BarRow
                    key={name}
                    label={name}
                    value={`${formatNumber(quantity)} terjual`}
                    share={quantity / topProducts[0].quantity}
                  />
                ))}
              </ol>
            </Panel>
            <Panel title="Metode bayar">
              <ul className="space-y-3">
                {payments.map((payment) => (
                  <BarRow
                    key={payment.method}
                    label={paymentLabels[payment.method]}
                    value={formatRupiah(payment.revenue)}
                    detail={`${formatNumber(payment.count)} transaksi`}
                    share={revenue > 0 ? payment.revenue / revenue : 0}
                  />
                ))}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-panel border border-line bg-surface p-5">
      <h2 className="mb-3 font-bold">{title}</h2>
      {children}
    </section>
  );
}

function BarRow({
  label,
  value,
  detail,
  share,
}: {
  label: string;
  value: string;
  detail?: string;
  /** Panjang batang, 0 sampai 1. */
  share: number;
}) {
  return (
    <li className="text-sm">
      <div className="flex justify-between gap-4">
        <span className="font-semibold">{label}</span>
        <span className="shrink-0 tabular-nums">{value}</span>
      </div>
      <div aria-hidden className="mt-1.5 h-2 rounded-r bg-brand-soft">
        <div
          className="h-full rounded-r bg-brand"
          style={{ width: `${share * 100}%` }}
        />
      </div>
      {detail && <p className="mt-1 text-muted">{detail}</p>}
    </li>
  );
}
