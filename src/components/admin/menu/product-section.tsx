"use client";

import { Plus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Table, type Column } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { formatNumber, formatRupiah, parseDigits } from "@/lib/format";
import { createId } from "@/lib/id";
import {
  sortedCategories,
  validateProduct,
  type ProductDraft,
} from "@/lib/menu";
import { groupsFor } from "@/lib/modifiers";
import { preparePhoto } from "@/lib/photo";
import { services } from "@/services";
import type { Catalog, Category, Product } from "@/types";
import { ActiveField, FormDialog, FormRow } from "../form-dialog";

export function ProductSection({ catalog }: { catalog: Catalog }) {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [editing, setEditing] = useState<ProductDraft | null>(null);

  const categories = sortedCategories(catalog);
  const categoryOf = (product: Product) =>
    categories.find((c) => c.id === product.categoryId);
  const keyword = search.trim().toLowerCase();
  const rows = categories
    .filter((c) => !categoryId || c.id === categoryId)
    .flatMap((c) => catalog.products.filter((p) => p.categoryId === c.id))
    .filter((p) => p.name.toLowerCase().includes(keyword));

  async function toggleSoldOut(product: Product) {
    try {
      await services.setSoldOut(product.id, !product.isSoldOut);
    } catch {
      toast(`${product.name} gagal diubah. Coba lagi.`, "error");
    }
  }

  const columns: Column<Product>[] = [
    {
      key: "name",
      header: "Nama",
      cell: (product) => {
        const groups = groupsFor(product, catalog);
        return (
          <span className="flex items-center gap-3">
            <span className="relative block h-10 w-16 shrink-0 overflow-hidden rounded-lg">
              <ProductPhoto src={product.photoUrl} />
            </span>
            <span>
              <span className="block font-semibold">{product.name}</span>
              <span className="block text-muted">
                {groups.map((g) => g.name).join(", ") || "Tanpa varian"}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      key: "category",
      header: "Kategori",
      cell: (product) => categoryOf(product)?.name,
    },
    {
      key: "price",
      header: "Harga",
      numeric: true,
      cell: (product) => formatRupiah(product.price),
    },
    {
      key: "status",
      header: "Status",
      cell: (product) => (
        <ProductStatus product={product} category={categoryOf(product)} />
      ),
    },
    {
      key: "action",
      header: "Aksi",
      numeric: true,
      cell: (product) => (
        <>
          <Button
            variant="ghost"
            className="px-3"
            aria-label={
              product.isSoldOut
                ? `Tandai ${product.name} tersedia`
                : `Tandai ${product.name} habis`
            }
            onClick={() => toggleSoldOut(product)}
          >
            {product.isSoldOut ? "Tandai tersedia" : "Tandai habis"}
          </Button>
          <Button
            variant="ghost"
            className="px-3"
            aria-label={`Ubah ${product.name}`}
            onClick={() => setEditing(product)}
          >
            Ubah
          </Button>
        </>
      ),
    },
  ];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end gap-4">
        <Field
          label="Cari menu"
          autoComplete="off"
          className="w-52"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          label="Kategori"
          className="w-48"
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Button
          className="ml-auto"
          onClick={() =>
            setEditing({
              id: createId(),
              name: "",
              categoryId,
              price: null,
              photoUrl: null,
              isActive: true,
              modifierGroupIds: [],
            })
          }
        >
          <Plus aria-hidden className="size-4.5" />
          Tambah menu
        </Button>
      </div>
      <Table
        caption="Daftar menu"
        columns={columns}
        rows={rows}
        rowKey={(product) => product.id}
        empty={
          keyword
            ? "Menu tidak ditemukan"
            : categoryId
              ? "Belum ada menu di kategori ini"
              : "Belum ada menu"
        }
      />
      {editing && (
        <ProductDialog
          initial={editing}
          catalog={catalog}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function ProductStatus({
  product,
  category,
}: {
  product: Product;
  category?: Category;
}) {
  if (!product.isActive) return <Badge>Nonaktif</Badge>;
  if (!category?.isActive) return <Badge>Kategori nonaktif</Badge>;
  if (product.isSoldOut) return <Badge tone="danger">Habis</Badge>;
  return <Badge>Dijual</Badge>;
}

function ProductDialog({
  initial,
  catalog,
  onClose,
}: {
  initial: ProductDraft;
  catalog: Catalog;
  onClose: () => void;
}) {
  const toast = useToast();
  const [draft, setDraft] = useState<ProductDraft>({
    id: initial.id,
    name: initial.name,
    categoryId: initial.categoryId,
    price: initial.price,
    photoUrl: initial.photoUrl,
    isActive: initial.isActive,
    modifierGroupIds: initial.modifierGroupIds,
  });
  // Foto baru diunggah saat disimpan, jadi Batal tidak meninggalkan file.
  const [newPhoto, setNewPhoto] = useState<Blob | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const change = (next: Partial<ProductDraft>) =>
    setDraft((current) => ({ ...current, ...next }));

  const { price, modifierGroupIds } = draft;
  const errors = validateProduct(draft, catalog);
  const shown = showErrors ? errors : {};
  const chosenNames = modifierGroupIds.flatMap(
    (id) => catalog.modifierGroups.find((g) => g.id === id)?.name ?? [],
  );

  async function save(price: number) {
    let { photoUrl } = draft;
    if (newPhoto) {
      photoUrl = await services.uploadPhoto(newPhoto);
      // Jika langkah berikutnya gagal, percobaan ulang tidak mengunggah lagi.
      change({ photoUrl });
      setNewPhoto(null);
    }
    await services.saveProduct({ ...draft, price, photoUrl });
  }

  return (
    <FormDialog
      title={initial.name ? "Ubah menu" : "Tambah menu"}
      onClose={onClose}
      onSubmit={() => {
        setShowErrors(true);
        return price === null || Object.keys(errors).length > 0
          ? null
          : save(price);
      }}
      onSaved={() => {
        toast(`${draft.name.trim()} disimpan`);
        onClose();
      }}
    >
      <Field
        label="Nama menu"
        maxLength={50}
        autoComplete="off"
        value={draft.name}
        error={shown.name}
        onChange={(event) => change({ name: event.target.value })}
      />
      <div className="grid grid-cols-2 items-start gap-4">
        <Select
          label="Kategori"
          value={draft.categoryId}
          error={shown.categoryId}
          onChange={(event) => change({ categoryId: event.target.value })}
        >
          <option value="" disabled>
            Pilih kategori
          </option>
          {sortedCategories(catalog).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {!c.isActive && " (nonaktif)"}
            </option>
          ))}
        </Select>
        <Field
          label="Harga"
          prefix="Rp"
          inputMode="numeric"
          autoComplete="off"
          value={price === null ? "" : formatNumber(price)}
          error={shown.price}
          onChange={(event) =>
            change({ price: parseDigits(event.target.value) })
          }
        />
      </div>
      <PhotoField
        photoUrl={draft.photoUrl}
        newPhoto={newPhoto}
        onPick={setNewPhoto}
        onRemove={() => {
          setNewPhoto(null);
          change({ photoUrl: null });
        }}
      />
      <ActiveField
        value={draft.isActive}
        onChange={(isActive) => change({ isActive })}
        hint={draft.isActive ? undefined : "Menu ini tidak tampil di Kasir"}
      />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">Varian</legend>
        <div className="space-y-2">
          {catalog.modifierGroups.map((group) => {
            const isChosen = modifierGroupIds.includes(group.id);
            return (
              <label
                key={group.id}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-control border border-line-strong px-3.5 py-2 text-sm has-checked:border-brand has-checked:bg-brand-soft"
              >
                <input
                  type="checkbox"
                  className="size-5 shrink-0 accent-brand"
                  checked={isChosen}
                  onChange={() =>
                    change({
                      modifierGroupIds: isChosen
                        ? modifierGroupIds.filter((id) => id !== group.id)
                        : [...modifierGroupIds, group.id],
                    })
                  }
                />
                <span>
                  <span className="block font-semibold">{group.name}</span>
                  <span className="block text-muted">
                    {group.modifiers.map((m) => m.name).join(", ")}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        {catalog.modifierGroups.length === 0 && (
          <p className="text-sm text-muted">
            Belum ada varian. Buat dulu di bagian Varian.
          </p>
        )}
        {chosenNames.length > 1 && (
          <p className="mt-2 text-sm text-muted">
            Urutan di Kasir mengikuti urutan dicentang: {chosenNames.join(", ")}
          </p>
        )}
      </fieldset>
    </FormDialog>
  );
}

function PhotoField({
  photoUrl,
  newPhoto,
  onPick,
  onRemove,
}: {
  photoUrl: string | null;
  newPhoto: Blob | null;
  onPick: (photo: Blob) => void;
  onRemove: () => void;
}) {
  const inputId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const src = newPhoto ? preview : photoUrl;

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function pick(file: File) {
    try {
      const photo = await preparePhoto(file);
      setPreview(URL.createObjectURL(photo));
      setError(null);
      onPick(photo);
    } catch {
      setError("Foto tidak bisa dibaca. Pakai file JPG, PNG, atau WebP.");
    }
  }

  return (
    <FormRow label="Foto">
      <div className="flex items-center gap-4">
        <span className="relative block h-20 w-32 shrink-0 overflow-hidden rounded-control">
          <ProductPhoto src={src} />
        </span>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          className="peer sr-only"
          onChange={(event) => {
            const [file] = event.target.files ?? [];
            // Dikosongkan supaya file yang sama bisa dipilih lagi.
            event.target.value = "";
            if (file) pick(file);
          }}
        />
        <label
          htmlFor={inputId}
          className="flex h-11 cursor-pointer items-center rounded-control border border-line-strong px-4 text-sm font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-brand hover:bg-brand-soft"
        >
          {src ? "Ganti foto" : "Pilih foto"}
        </label>
        {src && (
          <Button variant="ghost" onClick={onRemove}>
            Hapus foto
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </FormRow>
  );
}
