"use client";

import { Search, X } from "lucide-react";
import { useState } from "react";
import { ProductPhoto } from "@/components/product-photo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import type { Catalog, Product } from "@/types";

const ALL = "semua";

interface MenuPanelProps {
  catalog: Catalog;
  /** Jumlah tiap produk yang sudah ada di keranjang. */
  quantities: Map<string, number>;
  onPick: (product: Product) => void;
  onToggleSoldOut: (product: Product) => void;
}

export function MenuPanel({
  catalog,
  quantities,
  onPick,
  onToggleSoldOut,
}: MenuPanelProps) {
  // Selama aktif, ketukan menandai habis dan tidak menambah pesanan.
  const [isMarking, setIsMarking] = useState(false);
  const [categoryId, setCategoryId] = useState(ALL);
  const [search, setSearch] = useState("");

  const categories = catalog.categories
    .filter((c) => c.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const selected = categories.some((c) => c.id === categoryId)
    ? categoryId
    : ALL;
  const keyword = search.trim().toLowerCase();

  // Pencarian selalu mencakup semua kategori.
  const sections = categories
    .filter((c) => keyword || selected === ALL || c.id === selected)
    .map((category) => ({
      category,
      products: catalog.products.filter(
        (p) =>
          p.isActive &&
          p.categoryId === category.id &&
          p.name.toLowerCase().includes(keyword),
      ),
    }))
    .filter((section) => section.products.length > 0);

  return (
    <section aria-label="Menu" className="flex min-w-0 flex-1 flex-col">
      <div className="space-y-3 px-4 pt-4 pb-3">
        <div className="flex gap-2">
          <div className="flex h-11 min-w-0 flex-1 items-center rounded-control border border-line-strong bg-surface focus-within:outline-3 focus-within:outline-offset-1 focus-within:outline-brand">
            <Search aria-hidden className="ml-3 size-5 shrink-0 text-muted" />
            <input
              aria-label="Cari menu"
              placeholder="Cari menu"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-full w-full min-w-0 bg-transparent px-3 outline-none placeholder:text-muted"
            />
            {search && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
                className="flex size-11 shrink-0 items-center justify-center rounded-control text-muted"
              >
                <X aria-hidden className="size-5" />
              </button>
            )}
          </div>
          <Button
            variant={isMarking ? "primary" : "secondary"}
            onClick={() => setIsMarking(!isMarking)}
          >
            {isMarking ? "Selesai" : "Atur habis"}
          </Button>
        </div>
        {isMarking && (
          <p
            role="status"
            className="rounded-control bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-dark"
          >
            Ketuk menu untuk menandai habis atau tersedia lagi
          </p>
        )}

        <div
          role="group"
          aria-label="Kategori"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]"
        >
          {[{ id: ALL, name: "Semua" }, ...categories].map((category) => {
            const active = !keyword && selected === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSearch("");
                  setCategoryId(category.id);
                }}
                className={cn(
                  "h-11 shrink-0 rounded-control border px-3.5 text-sm font-semibold transition-colors",
                  active
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-surface hover:border-line-strong",
                )}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto px-4 pt-1 pb-6">
        {sections.map(({ category, products }) => (
          <div key={category.id}>
            <h2 className="mb-2 font-bold">{category.name}</h2>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-3">
              {products.map((product) => (
                <li key={product.id}>
                  <ProductTile
                    product={product}
                    quantity={quantities.get(product.id) ?? 0}
                    isMarking={isMarking}
                    onPress={isMarking ? onToggleSoldOut : onPick}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
        {sections.length === 0 && (
          <p className="py-10 text-center text-muted">
            {keyword
              ? `Tidak ada menu bernama "${search.trim()}"`
              : "Belum ada menu yang dijual"}
          </p>
        )}
      </div>
    </section>
  );
}

function ProductTile({
  product,
  quantity,
  isMarking,
  onPress,
}: {
  product: Product;
  quantity: number;
  isMarking: boolean;
  onPress: (product: Product) => void;
}) {
  return (
    <button
      type="button"
      disabled={product.isSoldOut && !isMarking}
      aria-pressed={isMarking ? product.isSoldOut : undefined}
      onClick={() => onPress(product)}
      className={cn(
        "flex h-full w-full flex-col overflow-hidden rounded-panel border text-left transition-colors",
        product.isSoldOut
          ? "border-dashed border-line-strong text-muted disabled:cursor-not-allowed"
          : "bg-surface hover:border-brand active:bg-brand-soft",
        !product.isSoldOut && (quantity > 0 ? "border-brand" : "border-line"),
      )}
    >
      <span className="relative block aspect-8/5 w-full">
        <ProductPhoto
          src={product.photoUrl}
          className={product.isSoldOut ? "opacity-45 grayscale" : undefined}
        />
        {product.isSoldOut ? (
          <span className="absolute top-2 right-2 rounded-md bg-ink px-2 py-0.5 text-sm font-bold text-white">
            Habis
          </span>
        ) : (
          quantity > 0 && (
            <span className="absolute top-2 right-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-brand px-1.5 text-sm font-bold text-white tabular-nums ring-2 ring-white">
              <span className="sr-only">Di keranjang: </span>
              {quantity}
            </span>
          )
        )}
      </span>
      <span className="flex flex-1 flex-col justify-between gap-1 px-3 pt-2 pb-2.5">
        <span className="line-clamp-2 leading-snug font-semibold">
          {product.name}
        </span>
        <span className="text-sm tabular-nums">
          {formatRupiah(product.price)}
        </span>
      </span>
    </button>
  );
}
