"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/load-state";
import { Segmented } from "@/components/ui/segmented";
import { AdminError } from "@/services/contract";

interface FormDialogProps {
  title: string;
  /** Kembalikan null jika isian belum benar dan belum ada yang disimpan. */
  onSubmit: () => Promise<void> | null;
  onSaved: () => void;
  onClose: () => void;
  /** Tombol tambahan di kiri bawah, misalnya hapus. */
  extraAction?: React.ReactNode;
  children: React.ReactNode;
}

export function FormDialog({
  title,
  onSubmit,
  onSaved,
  onClose,
  extraAction,
  children,
}: FormDialogProps) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function submit() {
    if (isSaving) return;
    const saving = onSubmit();
    if (!saving) {
      // Tunggu pesan kesalahan muncul, lalu bawa ke isian pertama yang salah.
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await saving;
      onSaved();
    } catch (cause) {
      setError(
        cause instanceof AdminError
          ? cause.message
          : "Gagal disimpan. Coba lagi.",
      );
      setIsSaving(false);
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      closeOnBackdrop={false}
      footer={
        <>
          {extraAction && <div className="mr-auto">{extraAction}</div>}
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form={formId} disabled={isSaving}>
            Simpan
          </Button>
        </>
      }
    >
      <form
        ref={formRef}
        id={formId}
        noValidate
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {error && <Alert>{error}</Alert>}
        {children}
      </form>
    </Dialog>
  );
}

/** Judul kecil untuk isian yang bukan Field, misalnya Segmented. */
export function FormRow({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p aria-hidden className="mb-1.5 text-sm font-semibold">
        {label}
      </p>
      {children}
      {hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ActiveField({
  value,
  hint,
  onChange,
}: {
  value: boolean;
  hint?: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <FormRow label="Status" hint={hint}>
      <Segmented
        label="Status"
        value={value ? "aktif" : "nonaktif"}
        options={[
          { value: "aktif", label: "Aktif" },
          { value: "nonaktif", label: "Nonaktif" },
        ]}
        onChange={(next) => onChange(next === "aktif")}
      />
    </FormRow>
  );
}
