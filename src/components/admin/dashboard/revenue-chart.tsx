"use client";

import { useState } from "react";
import { Table } from "@/components/ui/table";
import { cn } from "@/lib/cn";
import {
  formatCompact,
  formatNumber,
  formatPeriod,
  formatPeriodShort,
  formatRupiah,
} from "@/lib/format";
import { axisTicks, type SalesPeriod } from "@/lib/sales";

const MAX_LABELS = 8;

/**
 * Grafik batang untuk dilihat dan disentuh. Pembaca layar dan keyboard
 * memakai tabel di bawahnya, yang isinya sama.
 */
export function RevenueChart({ periods }: { periods: SalesPeriod[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const best = periods.reduce((a, b) => (b.revenue > a.revenue ? b : a));
  const active = periods.find((p) => p.key === activeKey);
  const ticks = axisTicks(best.revenue);
  const top = ticks[ticks.length - 1] || 1;
  const labelEvery = Math.ceil(periods.length / MAX_LABELS);

  return (
    <>
      {/* Jarak atas menampung keterangan di batang tertinggi. */}
      <div aria-hidden className="pt-12">
        <div className="flex h-52 gap-3">
          <div className="relative w-11 shrink-0 text-right text-xs text-muted tabular-nums">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute right-0 translate-y-1/2 whitespace-nowrap"
                style={{ bottom: `${(tick / top) * 100}%` }}
              >
                {formatCompact(tick)}
              </span>
            ))}
          </div>
          <div className="relative min-w-0 flex-1">
            {ticks.map((tick) => (
              <span
                key={tick}
                className="absolute inset-x-0 border-t border-line"
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
            <div
              className="relative flex h-full"
              onPointerLeave={(event) => {
                // Di layar sentuh, keterangan tetap ada setelah jari diangkat.
                if (event.pointerType === "mouse") setActiveKey(null);
              }}
            >
              {periods.map((period, index) => {
                const height = `${(period.revenue / top) * 100}%`;
                const isActive = period === active;
                return (
                  // Seluruh kolom bisa disentuh, bukan hanya batangnya.
                  <div
                    key={period.key}
                    className={cn(
                      "relative flex h-full min-w-0 flex-1 items-end justify-center",
                      isActive && "bg-brand-soft",
                    )}
                    onPointerEnter={() => setActiveKey(period.key)}
                    onPointerDown={() => setActiveKey(period.key)}
                  >
                    <div
                      className={cn(
                        "w-4/5 max-w-14 rounded-t transition-colors",
                        // Hanya yang disentuh, atau yang tertinggi, yang tua.
                        period === (active ?? best)
                          ? "bg-brand"
                          : "bg-brand-mid",
                      )}
                      style={{ height }}
                    />
                    {isActive && (
                      <ChartLabel
                        bottom={height}
                        position={index / (periods.length - 1 || 1)}
                        className="rounded-lg bg-ink px-3 py-1.5 text-white shadow-lg"
                      >
                        <span className="block font-bold">
                          {formatRupiah(period.revenue)}
                        </span>
                        {formatPeriod(period.key)},{" "}
                        {formatNumber(period.count)} transaksi
                      </ChartLabel>
                    )}
                    {!active && period === best && (
                      <ChartLabel
                        bottom={height}
                        position={index / (periods.length - 1 || 1)}
                        className="font-bold"
                      >
                        {formatRupiah(period.revenue)}
                      </ChartLabel>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="mt-2 ml-14 flex h-4 text-xs text-muted">
          {periods.map((period, index) => (
            <span
              key={period.key}
              className="flex min-w-0 flex-1 justify-center whitespace-nowrap"
            >
              {/* Dihitung dari kanan agar periode terbaru selalu berlabel. */}
              {(periods.length - 1 - index) % labelEvery === 0 &&
                formatPeriodShort(period.key)}
            </span>
          ))}
        </div>
      </div>
      <details className="mt-2 -mb-2">
        <summary className="flex h-11 w-fit cursor-pointer items-center rounded-control text-sm font-semibold text-brand underline-offset-4 hover:underline">
          Lihat angka lengkap
        </summary>
        <div className="mb-2">
          <Table
            caption="Omzet per periode"
            columns={[
              {
                key: "period",
                header: "Periode",
                cell: (period) => formatPeriod(period.key),
              },
              {
                key: "count",
                header: "Transaksi",
                numeric: true,
                cell: (period) => formatNumber(period.count),
              },
              {
                key: "revenue",
                header: "Omzet",
                numeric: true,
                cell: (period) => formatRupiah(period.revenue),
              },
            ]}
            rows={periods}
            rowKey={(period) => period.key}
            empty="Belum ada transaksi"
          />
        </div>
      </details>
    </>
  );
}

/** Keterangan di atas batang, digeser ke dalam jika dekat tepi grafik. */
function ChartLabel({
  bottom,
  position,
  className,
  children,
}: {
  bottom: string;
  /** Letak batang, 0 di kiri sampai 1 di kanan. */
  position: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute z-10 mb-1.5 text-xs whitespace-nowrap tabular-nums",
        position < 0.2
          ? "left-0"
          : position > 0.8
            ? "right-0"
            : "left-1/2 -translate-x-1/2",
        className,
      )}
      style={{ bottom }}
    >
      {children}
    </div>
  );
}
