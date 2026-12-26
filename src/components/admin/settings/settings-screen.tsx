"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Alert, Loading, LoadError } from "@/components/ui/load-state";
import { useToast } from "@/components/ui/toast";
import { formatPercent, formatRupiah } from "@/lib/format";
import { percentOf } from "@/lib/pricing";
import { parsePercent, validateSettings } from "@/lib/settings";
import { services } from "@/services";
import { AdminError } from "@/services/contract";
import { useService } from "@/services/use-service";
import type { Settings } from "@/types";

const EXAMPLE = 100_000;

export function SettingsScreen() {
  const settings = useService(services.getSettings);
  return (
    <div className="max-w-xl p-6">
      <h1 className="mb-5 text-2xl font-bold">Pengaturan</h1>
      {settings.status === "error" && (
        <LoadError
          subject="Pengaturan"
          isStale={settings.data !== null}
          onRetry={settings.retry}
          className="mb-4"
        />
      )}
      {settings.status === "loading" && <Loading />}
      {settings.data && (
        <>
          <SettingsForm
            // Isian ikut diperbarui jika pengaturan berubah dari tempat lain.
            key={JSON.stringify(settings.data)}
            settings={settings.data}
          />
          <DemoData />
        </>
      )}
    </div>
  );
}

function DemoData() {
  const toast = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);

  async function reset() {
    setIsConfirming(false);
    setIsPending(true);
    try {
      await services.resetDemoData();
      toast("Data demo dikembalikan");
    } catch {
      toast("Data demo gagal dikembalikan. Coba lagi.", "error");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <section className="mt-6 rounded-panel border border-line bg-surface p-5">
      <h2 className="font-bold">Data demo</h2>
      <p className="mt-1 text-sm text-muted">
        Mengembalikan menu dan pengaturan awal, serta mengisi transaksi contoh
        14 hari terakhir.
      </p>
      <Button
        variant="secondary"
        className="mt-4"
        disabled={isPending}
        onClick={() => setIsConfirming(true)}
      >
        {isPending ? "Mengembalikan..." : "Kembalikan data demo"}
      </Button>
      {isConfirming && (
        <Dialog
          open
          onClose={() => setIsConfirming(false)}
          title="Kembalikan data demo?"
          footer={
            <>
              <Button variant="ghost" onClick={() => setIsConfirming(false)}>
                Batal
              </Button>
              <Button variant="danger" onClick={reset}>
                Hapus dan kembalikan
              </Button>
            </>
          }
        >
          Semua menu, foto, pengaturan, dan transaksi saat ini dihapus permanen
          di semua perangkat, lalu diganti data contoh.
        </Dialog>
      )}
    </section>
  );
}

function SettingsForm({ settings }: { settings: Settings }) {
  const toast = useToast();
  const [storeName, setStoreName] = useState(settings.storeName);
  const [address, setAddress] = useState(settings.address);
  const [taxText, setTaxText] = useState(
    formatPercent(settings.taxPercent).replace("%", ""),
  );
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const taxPercent = parsePercent(taxText);
  const errors = validateSettings({ storeName, address, taxPercent });
  const shown = showErrors ? errors : {};

  async function save() {
    setShowErrors(true);
    if (isSaving || taxPercent === null || Object.keys(errors).length > 0) {
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await services.saveSettings({ storeName, address, taxPercent });
      toast("Pengaturan disimpan");
    } catch (cause) {
      setError(
        cause instanceof AdminError
          ? cause.message
          : "Gagal disimpan. Coba lagi.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form
      noValidate
      className="space-y-4 rounded-panel border border-line bg-surface p-5"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {error && <Alert>{error}</Alert>}
      <Field
        label="Nama toko"
        maxLength={40}
        autoComplete="off"
        value={storeName}
        error={shown.storeName}
        hint="Tampil di bagian atas struk"
        onChange={(event) => setStoreName(event.target.value)}
      />
      <Field
        label="Alamat (opsional)"
        maxLength={120}
        autoComplete="off"
        value={address}
        onChange={(event) => setAddress(event.target.value)}
      />
      <Field
        label="Pajak (%)"
        inputMode="decimal"
        autoComplete="off"
        maxLength={6}
        className="max-w-xs"
        value={taxText}
        error={shown.taxPercent}
        hint={
          taxPercent !== null && !errors.taxPercent
            ? `Belanja ${formatRupiah(EXAMPLE)} kena pajak ${formatRupiah(percentOf(EXAMPLE, taxPercent))}`
            : undefined
        }
        onChange={(event) => setTaxText(event.target.value)}
      />
      <p className="text-sm text-muted">
        Pajak baru langsung berlaku di Kasir. Pajak di transaksi lama tidak
        berubah.
      </p>
      <Button type="submit" disabled={isSaving}>
        Simpan
      </Button>
    </form>
  );
}
