"use client";

import { useCallback, useState } from "react";
import { ReceiptDialog } from "@/components/receipt/receipt-dialog";
import { paymentLabels } from "@/components/receipt/receipt";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Loading, LoadError } from "@/components/ui/load-state";
import { Table, type Column } from "@/components/ui/table";
import { formatDate, formatRupiah, formatTime, toDayKey } from "@/lib/format";
import { customerLabel, matchesNumber } from "@/lib/orders";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import type { Order } from "@/types";

export function HistoryScreen() {
  const { status, data: profile, retry } = useService(services.getProfile);
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Riwayat transaksi</h1>
      {status === "error" && !profile && (
        <LoadError subject="Riwayat" onRetry={retry} className="mt-4" />
      )}
      {status === "loading" && <Loading className="mt-4" />}
      {profile && <History isAdmin={profile.role === "admin"} />}
    </div>
  );
}

function History({ isAdmin }: { isAdmin: boolean }) {
  const [today] = useState(() => toDayKey(new Date().toISOString()));
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState<Order | null>(null);

  const settings = useService(services.getSettings);
  const orders = useService(
    useCallback(() => services.getOrders({ from, to }), [from, to]),
  );

  // Pengaturan dipakai di struk, jadi kegagalannya juga perlu terlihat.
  const hasFailed = orders.status === "error" || settings.status === "error";
  const rangeError =
    !from || !to
      ? "Isi kedua tanggal"
      : from > to
        ? "Harus setelah tanggal awal"
        : undefined;
  const rows = rangeError
    ? []
    : (orders.data ?? []).filter((order) => matchesNumber(order, search));
  const empty = rangeError
    ? "Perbaiki rentang tanggal dulu"
    : orders.status === "error"
      ? "Riwayat gagal dimuat"
      : orders.status === "loading"
        ? "Memuat..."
        : search
          ? "Nomor pesanan tidak ditemukan"
          : "Belum ada transaksi";

  const columns: Column<Order>[] = [
    {
      key: "number",
      header: "Nomor",
      cell: (order) => (
        <span className="font-bold tabular-nums">{order.number}</span>
      ),
    },
    {
      key: "time",
      header: "Waktu",
      cell: (order) => (
        <span className="whitespace-nowrap tabular-nums">
          {isAdmin && `${formatDate(order.createdAt)}, `}
          {formatTime(order.createdAt)}
        </span>
      ),
    },
    { key: "customer", header: "Pelanggan", cell: customerLabel },
    {
      key: "method",
      header: "Bayar",
      cell: (order) => paymentLabels[order.payment.method],
    },
    {
      key: "status",
      header: "Status",
      cell: (order) => <StatusBadge status={order.status} />,
    },
    {
      key: "total",
      header: "Total",
      numeric: true,
      cell: (order) => formatRupiah(order.total),
    },
    {
      key: "action",
      header: "Struk",
      numeric: true,
      cell: (order) => (
        <Button
          variant="ghost"
          aria-label={`Lihat struk pesanan ${order.number}`}
          onClick={() => setOpened(order)}
        >
          Lihat
        </Button>
      ),
    },
  ];
  const notes = opened?.items.filter((item) => item.note) ?? [];

  return (
    <>
      <div className="mt-5 mb-4 flex flex-wrap items-start gap-4">
        <Field
          label="Nomor pesanan"
          placeholder="Misalnya 007"
          inputMode="numeric"
          autoComplete="off"
          className="w-44"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {isAdmin && (
          <>
            <Field
              label="Dari tanggal"
              type="date"
              max={today}
              className="w-44"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
            />
            <Field
              label="Sampai tanggal"
              type="date"
              max={today}
              className="w-44"
              value={to}
              error={rangeError}
              onChange={(event) => setTo(event.target.value)}
            />
          </>
        )}
        <p aria-live="polite" className="ml-auto self-end pb-2.5 font-semibold">
          {isAdmin ? "" : "Hari ini, "}
          {rows.length} transaksi
        </p>
      </div>

      {hasFailed && (
        <LoadError
          subject="Riwayat"
          isStale={orders.data !== null && settings.data !== null}
          onRetry={() => {
            orders.retry();
            settings.retry();
          }}
          className="mb-4"
        />
      )}
      <Table
        caption="Daftar transaksi"
        columns={columns}
        rows={rows}
        rowKey={(order) => order.id}
        empty={empty}
      />

      {opened && settings.data && (
        <ReceiptDialog
          order={opened}
          settings={settings.data}
          title={`Pesanan ${opened.number}`}
          closeLabel="Tutup"
          onClose={() => setOpened(null)}
        >
          <div className="mb-5 space-y-3">
            <StatusBadge status={opened.status} />
            {notes.length > 0 && (
              <ul className="text-sm">
                {notes.map((item) => (
                  <li key={item.id}>
                    <span className="font-semibold">
                      Catatan {item.name}:
                    </span>{" "}
                    {item.note}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </ReceiptDialog>
      )}
    </>
  );
}
