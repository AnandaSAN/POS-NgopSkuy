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

const MAX_LABELS = 10;

/**
 * Grafik batang untuk dilihat dan disentuh. Pembaca layar dan keyboard
 * memakai tabel di bawahnya, yang isinya sama.
 */
export function RevenueChart({ periods }: { periods: SalesPeriod[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const best = periods.reduce((a, b) => (b.revenue > a.revenue ? b : a));
  const active = periods.find((p) => p.key === activeKey);
  const shown = active ?? best;
  const ticks = axisTicks(best.revenue);
  const top = ticks[ticks.length - 1] || 1;
  const labelEvery = Math.ceil(periods.length / MAX_LABELS);

  return (
    <>
      <div aria-hidden>
        <p className="mb-4 text-sm">
          <span className="font-bold tabular-nums">
            {formatRupiah(shown.revenue)}
          </span>{" "}
          <span className="text-muted">
            {!active && "tertinggi, "}
            {formatPeriod(shown.key)}, {formatNumber(shown.count)} transaksi
          </span>
        </p>
        <div className="flex h-48 gap-3">
          <div className="relative w-12 shrink-0 text-right text-xs text-muted tabular-nums">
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
              onPointerLeave={() => setActiveKey(null)}
            >
              {periods.map((period) => (
                // Seluruh kolom bisa disentuh, bukan hanya batangnya.
                <div
                  key={period.key}
                  className="flex h-full min-w-0 flex-1 items-end justify-center px-px"
                  onPointerEnter={() => setActiveKey(period.key)}
                  onPointerDown={() => setActiveKey(period.key)}
                >
                  <div
                    className={cn(
                      "w-full max-w-6 rounded-t bg-brand transition-opacity",
                      active && active !== period && "opacity-45",
                    )}
                    style={{ height: `${(period.revenue / top) * 100}%` }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-2 ml-15 flex h-4 text-xs text-muted">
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
      <details className="mt-4">
        <summary className="flex h-11 w-fit cursor-pointer items-center rounded-control text-sm font-semibold text-brand underline-offset-4 hover:underline">
          Lihat angka lengkap
        </summary>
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
      </details>
    </>
  );
}
