"use client";

import { ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { Table, type Column } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatNumber, formatRupiah, parseDigits } from "@/lib/format";
import { createId } from "@/lib/id";
import {
  moveItem,
  productsUsing,
  validateGroup,
  type GroupInput,
} from "@/lib/menu";
import { services } from "@/services";
import type { Catalog, ModifierGroup } from "@/types";
import { FormDialog, FormRow } from "../form-dialog";

type Option = GroupInput["modifiers"][number];

const newOption = (): Option => ({
  id: createId(),
  name: "",
  priceDelta: 0,
  isDefault: false,
});

function ruleText({ isRequired, maxSelect }: ModifierGroup): string {
  return `${isRequired ? "Wajib" : "Opsional"}, ${
    maxSelect === 1 ? "pilih satu" : `maksimal ${maxSelect}`
  }`;
}

export function GroupSection({ catalog }: { catalog: Catalog }) {
  const toast = useToast();
  const [editing, setEditing] = useState<GroupInput | null>(null);
  const [deleting, setDeleting] = useState<GroupInput | null>(null);
  const usageOf = (id: string) => productsUsing(catalog, id).length;

  async function remove(group: GroupInput) {
    setDeleting(null);
    try {
      await services.deleteModifierGroup(group.id);
      toast(`Varian ${group.name} dihapus`);
    } catch {
      toast(`Varian ${group.name} gagal dihapus. Coba lagi.`, "error");
    }
  }

  const columns: Column<ModifierGroup>[] = [
    {
      key: "name",
      header: "Nama",
      cell: (group) => <span className="font-semibold">{group.name}</span>,
    },
    {
      key: "rule",
      header: "Aturan",
      cell: (group) => (
        <span className="whitespace-nowrap">{ruleText(group)}</span>
      ),
    },
    {
      key: "options",
      header: "Pilihan",
      cell: (group) =>
        group.modifiers
          .map((m) =>
            m.priceDelta > 0
              ? `${m.name} +${formatRupiah(m.priceDelta)}`
              : m.name,
          )
          .join(", "),
    },
    {
      key: "usage",
      header: "Dipakai",
      cell: (group) => (
        <span className="whitespace-nowrap">{usageOf(group.id)} menu</span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      numeric: true,
      cell: (group) => (
        <Button
          variant="ghost"
          aria-label={`Ubah varian ${group.name}`}
          onClick={() => setEditing(group)}
        >
          Ubah
        </Button>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-muted">
          Varian dipasang ke menu lewat tombol Ubah di bagian Menu.
        </p>
        <Button
          onClick={() =>
            setEditing({
              id: createId(),
              name: "",
              isRequired: true,
              maxSelect: 1,
              modifiers: [newOption(), newOption()],
            })
          }
        >
          <Plus aria-hidden className="size-4.5" />
          Tambah varian
        </Button>
      </div>
      <Table
        caption="Daftar varian"
        columns={columns}
        rows={catalog.modifierGroups}
        rowKey={(group) => group.id}
        empty="Belum ada varian"
      />
      {editing && (
        <GroupDialog
          initial={editing}
          usage={usageOf(editing.id)}
          onClose={() => setEditing(null)}
          onDelete={
            catalog.modifierGroups.some((g) => g.id === editing.id)
              ? () => {
                  setDeleting(editing);
                  setEditing(null);
                }
              : undefined
          }
        />
      )}
      {deleting && (
        <Dialog
          open
          onClose={() => setDeleting(null)}
          title={`Hapus varian ${deleting.name}?`}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDeleting(null)}>
                Batal
              </Button>
              <Button variant="danger" onClick={() => remove(deleting)}>
                Hapus
              </Button>
            </>
          }
        >
          {usageOf(deleting.id) > 0 &&
            `Varian ini dilepas dari ${usageOf(deleting.id)} menu. `}
          Transaksi lama tidak berubah. Varian yang dihapus tidak bisa
          dikembalikan.
        </Dialog>
      )}
    </>
  );
}

function GroupDialog({
  initial,
  usage,
  onClose,
  onDelete,
}: {
  initial: GroupInput;
  usage: number;
  onClose: () => void;
  onDelete?: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(initial.name);
  const [isRequired, setIsRequired] = useState(initial.isRequired);
  const [isMultiple, setIsMultiple] = useState(initial.maxSelect > 1);
  const [limit, setLimit] = useState<number | null>(
    Math.max(initial.maxSelect, 2),
  );
  const [options, setOptions] = useState<Option[]>(initial.modifiers);
  const [showErrors, setShowErrors] = useState(false);

  const input: GroupInput = {
    id: initial.id,
    name,
    isRequired,
    // Batas 1 di mode banyak dianggap belum diisi, bukan pilihan tunggal.
    maxSelect: !isMultiple ? 1 : limit !== null && limit > 1 ? limit : 0,
    modifiers: options,
  };
  const errors = validateGroup(input);
  const shown = showErrors ? errors : {};

  function changeOption(id: string, next: Partial<Option>) {
    setOptions((current) =>
      current.map((o) => (o.id === id ? { ...o, ...next } : o)),
    );
  }

  function toggleDefault(option: Option) {
    setOptions((current) =>
      current.map((o) => {
        if (o.id === option.id) return { ...o, isDefault: !option.isDefault };
        // Pilihan tunggal hanya punya satu bawaan.
        return isMultiple ? o : { ...o, isDefault: false };
      }),
    );
  }

  function changeMode(multiple: boolean) {
    setIsMultiple(multiple);
    if (multiple) return;
    setOptions((current) => {
      const first = current.find((o) => o.isDefault);
      return current.map((o) => ({ ...o, isDefault: o === first }));
    });
  }

  return (
    <FormDialog
      title={initial.name ? "Ubah varian" : "Tambah varian"}
      onClose={onClose}
      onSubmit={() => {
        setShowErrors(true);
        return Object.keys(errors).length > 0
          ? null
          : services.saveModifierGroup(input);
      }}
      onSaved={() => {
        toast(`Varian ${name.trim()} disimpan`);
        onClose();
      }}
      extraAction={
        onDelete && (
          <Button
            variant="ghost"
            className="-ml-3 text-danger hover:bg-danger-soft"
            onClick={onDelete}
          >
            Hapus varian
          </Button>
        )
      }
    >
      <Field
        label="Nama varian"
        placeholder="Misalnya: Ukuran"
        maxLength={30}
        autoComplete="off"
        value={name}
        error={shown.name}
        hint={
          usage > 0 ? `Perubahan berlaku untuk ${usage} menu` : undefined
        }
        onChange={(event) => setName(event.target.value)}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormRow label="Kasir harus memilih?">
          <Segmented
            label="Kasir harus memilih?"
            value={isRequired ? "wajib" : "opsional"}
            options={[
              { value: "wajib", label: "Wajib" },
              { value: "opsional", label: "Opsional" },
            ]}
            onChange={(next) => setIsRequired(next === "wajib")}
          />
        </FormRow>
        <FormRow label="Jumlah pilihan">
          <Segmented
            label="Jumlah pilihan"
            value={isMultiple ? "banyak" : "satu"}
            options={[
              { value: "satu", label: "Satu" },
              { value: "banyak", label: "Banyak" },
            ]}
            onChange={(next) => changeMode(next === "banyak")}
          />
        </FormRow>
      </div>
      {isMultiple && (
        <Field
          label="Maksimal pilihan"
          inputMode="numeric"
          autoComplete="off"
          className="w-60"
          value={limit ?? ""}
          error={shown.maxSelect}
          onChange={(event) => setLimit(parseDigits(event.target.value))}
        />
      )}
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">
          Daftar pilihan dan tambahan harga
        </legend>
        <ul className="space-y-2">
          {options.map((option, index) => {
            const label = option.name.trim() || `pilihan ${index + 1}`;
            return (
              <li key={option.id} className="flex items-start gap-1">
                <Field
                  hideLabel
                  label={`Nama pilihan ${index + 1}`}
                  placeholder="Nama pilihan"
                  maxLength={30}
                  autoComplete="off"
                  className="mr-1 min-w-0 flex-1"
                  value={option.name}
                  error={shown[option.id]}
                  onChange={(event) =>
                    changeOption(option.id, { name: event.target.value })
                  }
                />
                <Field
                  hideLabel
                  label={`Tambahan harga ${label}`}
                  prefix="+Rp"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="0"
                  className="w-30"
                  value={
                    option.priceDelta > 0 ? formatNumber(option.priceDelta) : ""
                  }
                  onChange={(event) =>
                    changeOption(option.id, {
                      priceDelta: parseDigits(event.target.value) ?? 0,
                    })
                  }
                />
                <label className="flex h-11 cursor-pointer items-center gap-2 px-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    aria-label={`Jadikan ${label} pilihan bawaan`}
                    className="size-5 accent-brand"
                    checked={option.isDefault}
                    onChange={() => toggleDefault(option)}
                  />
                  Bawaan
                </label>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Naikkan ${label}`}
                  disabled={index === 0}
                  onClick={() => setOptions(moveItem(options, index, -1))}
                >
                  <ArrowUp aria-hidden className="size-4.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Hapus ${label}`}
                  onClick={() =>
                    setOptions(options.filter((o) => o.id !== option.id))
                  }
                >
                  <Trash2 aria-hidden className="size-4.5" />
                </Button>
              </li>
            );
          })}
        </ul>
        {shown.modifiers && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {shown.modifiers}
          </p>
        )}
        <Button
          variant="secondary"
          className="mt-3"
          onClick={() => setOptions([...options, newOption()])}
        >
          <Plus aria-hidden className="size-4.5" />
          Tambah pilihan
        </Button>
        {isRequired && !options.some((o) => o.isDefault) && (
          <p className="mt-3 text-sm text-muted">
            Tanpa pilihan bawaan, kasir harus memilih dulu setiap kali memesan.
          </p>
        )}
      </fieldset>
    </FormDialog>
  );
}
