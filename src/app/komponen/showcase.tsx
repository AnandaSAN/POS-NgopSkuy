"use client";

import { useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Table, type Column } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatRupiah } from "@/lib/format";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import type { Product } from "@/types";

const columns: Column<Product>[] = [
  { key: "name", header: "Produk", cell: (p) => p.name },
  {
    key: "status",
    header: "Status",
    cell: (p) =>
      p.isSoldOut ? <Badge tone="danger">Habis</Badge> : <Badge>Tersedia</Badge>,
  },
  {
    key: "price",
    header: "Harga",
    numeric: true,
    cell: (p) => formatRupiah(p.price),
  },
];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function ComponentShowcase() {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const catalog = useService(services.getCatalog);

  return (
    <main className="mx-auto max-w-4xl space-y-10 p-6 pb-24">
      <h1 className="text-2xl font-bold">Komponen dasar</h1>

      <Section title="Tombol">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg">Bayar {formatRupiah(88000)}</Button>
          <Button>Tambah</Button>
          <Button variant="secondary">Uang pas</Button>
          <Button variant="ghost">Batal</Button>
          <Button variant="danger">Hapus</Button>
          <Button disabled>Menu habis</Button>
        </div>
      </Section>

      <Section title="Isian">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Nama pelanggan" hint="Boleh dikosongkan" />
          <Field label="Uang diterima" prefix="Rp" inputMode="numeric" />
          <Field label="Nomor meja" error="Isi nomor meja dulu" />
        </div>
      </Section>

      <Section title="Status">
        <div className="flex flex-wrap gap-3">
          <StatusBadge status="baru" />
          <StatusBadge status="diproses" />
          <StatusBadge status="selesai" />
          <Badge tone="danger">Habis</Badge>
        </div>
      </Section>

      <Section title="Dialog dan notifikasi">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setOpen(true)}>
            Buka dialog
          </Button>
          <Button variant="secondary" onClick={() => toast("Pesanan tersimpan")}>
            Notifikasi berhasil
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast("Pesanan gagal disimpan. Coba lagi.", "error")}
          >
            Notifikasi gagal
          </Button>
        </div>
        <Dialog
          open={open}
          onClose={() => setOpen(false)}
          title="Hapus item?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Batal
              </Button>
              <Button variant="danger" onClick={() => setOpen(false)}>
                Hapus
              </Button>
            </>
          }
        >
          Cafe latte akan dikeluarkan dari keranjang.
        </Dialog>
      </Section>

      <Section title="Tabel">
        <Table
          caption="Daftar produk contoh"
          columns={columns}
          rows={catalog.data?.products ?? []}
          rowKey={(p) => p.id}
          empty={
            catalog.status === "error" ? "Menu gagal dimuat" : "Memuat menu..."
          }
        />
      </Section>
    </main>
  );
}
