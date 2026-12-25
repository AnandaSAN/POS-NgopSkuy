"use client";

import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Table, type Column } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { createId } from "@/lib/id";
import {
  sortedCategories,
  validateCategory,
  type CategoryInput,
} from "@/lib/menu";
import { services } from "@/services";
import type { Catalog, Category } from "@/types";
import { ActiveField, FormDialog } from "../form-dialog";

export function CategorySection({ catalog }: { catalog: Catalog }) {
  const toast = useToast();
  const [editing, setEditing] = useState<CategoryInput | null>(null);
  const rows = sortedCategories(catalog);
  const countOf = (id: string) =>
    catalog.products.filter((p) => p.categoryId === id).length;

  async function move(category: Category, step: -1 | 1) {
    try {
      await services.moveCategory(category.id, step);
    } catch {
      toast("Urutan gagal diubah. Coba lagi.", "error");
    }
  }

  const columns: Column<Category>[] = [
    {
      key: "order",
      header: "Urutan",
      cell: (category) => (
        <span className="-ml-3 flex">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Naikkan ${category.name}`}
            disabled={category.id === rows[0].id}
            onClick={() => move(category, -1)}
          >
            <ArrowUp aria-hidden className="size-4.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Turunkan ${category.name}`}
            disabled={category.id === rows[rows.length - 1].id}
            onClick={() => move(category, 1)}
          >
            <ArrowDown aria-hidden className="size-4.5" />
          </Button>
        </span>
      ),
    },
    {
      key: "name",
      header: "Nama",
      cell: (category) => (
        <span className="font-semibold">{category.name}</span>
      ),
    },
    {
      key: "count",
      header: "Isi",
      cell: (category) => `${countOf(category.id)} menu`,
    },
    {
      key: "status",
      header: "Status",
      cell: (category) => (
        <Badge>{category.isActive ? "Aktif" : "Nonaktif"}</Badge>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      numeric: true,
      cell: (category) => (
        <Button
          variant="ghost"
          aria-label={`Ubah kategori ${category.name}`}
          onClick={() => setEditing(category)}
        >
          Ubah
        </Button>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button
          onClick={() =>
            setEditing({ id: createId(), name: "", isActive: true })
          }
        >
          <Plus aria-hidden className="size-4.5" />
          Tambah kategori
        </Button>
      </div>
      <Table
        caption="Daftar kategori"
        columns={columns}
        rows={rows}
        rowKey={(category) => category.id}
        empty="Belum ada kategori"
      />
      {editing && (
        <CategoryDialog
          initial={editing}
          catalog={catalog}
          productCount={countOf(editing.id)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function CategoryDialog({
  initial,
  catalog,
  productCount,
  onClose,
}: {
  initial: CategoryInput;
  catalog: Catalog;
  productCount: number;
  onClose: () => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(initial.name);
  const [isActive, setIsActive] = useState(initial.isActive);
  const [showErrors, setShowErrors] = useState(false);

  const input = { id: initial.id, name, isActive };
  const errors = validateCategory(input, catalog);

  return (
    <FormDialog
      title={initial.name ? "Ubah kategori" : "Tambah kategori"}
      onClose={onClose}
      onSubmit={() => {
        setShowErrors(true);
        return Object.keys(errors).length > 0
          ? null
          : services.saveCategory(input);
      }}
      onSaved={() => {
        toast(`Kategori ${name.trim()} disimpan`);
        onClose();
      }}
    >
      <Field
        label="Nama kategori"
        maxLength={30}
        autoComplete="off"
        value={name}
        error={showErrors ? errors.name : undefined}
        onChange={(event) => setName(event.target.value)}
      />
      <ActiveField
        value={isActive}
        onChange={setIsActive}
        hint={
          !isActive && productCount > 0
            ? `${productCount} menu di kategori ini ikut tidak dijual`
            : undefined
        }
      />
    </FormDialog>
  );
}
