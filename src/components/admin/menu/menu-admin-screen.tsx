"use client";

import { useState } from "react";
import { Loading, LoadError } from "@/components/ui/load-state";
import { Segmented } from "@/components/ui/segmented";
import { services } from "@/services";
import { useService } from "@/services/use-service";
import { CategorySection } from "./category-section";
import { GroupSection } from "./group-section";
import { ProductSection } from "./product-section";

const sections = {
  menu: ProductSection,
  kategori: CategorySection,
  varian: GroupSection,
};
type SectionName = keyof typeof sections;

export function MenuAdminScreen() {
  const catalog = useService(services.getCatalog);
  const [section, setSection] = useState<SectionName>("menu");
  const Section = sections[section];

  return (
    <div className="p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Kelola menu</h1>
        <div className="w-80 rounded-control border border-line">
          <Segmented<SectionName>
            label="Bagian"
            value={section}
            options={[
              { value: "menu", label: "Menu" },
              { value: "kategori", label: "Kategori" },
              { value: "varian", label: "Varian" },
            ]}
            onChange={setSection}
          />
        </div>
      </div>
      {catalog.status === "error" && (
        <LoadError
          subject="Menu"
          isStale={catalog.data !== null}
          onRetry={catalog.retry}
          className="mb-4"
        />
      )}
      {catalog.status === "loading" && <Loading>Memuat menu...</Loading>}
      {catalog.data && <Section catalog={catalog.data} />}
    </div>
  );
}
