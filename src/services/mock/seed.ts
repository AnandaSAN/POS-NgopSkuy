import type {
  Catalog,
  Modifier,
  ModifierGroup,
  Product,
  Profile,
  Role,
  Settings,
} from "@/types";

function group(
  id: string,
  name: string,
  isRequired: boolean,
  maxSelect: number,
  options: [name: string, priceDelta: number, isDefault?: boolean][],
): ModifierGroup {
  const modifiers: Modifier[] = options.map(
    ([optionName, priceDelta, isDefault = false], index) => ({
      id: `${id}-${index + 1}`,
      name: optionName,
      priceDelta,
      isDefault,
      sortOrder: index + 1,
    }),
  );
  return { id, name, isRequired, maxSelect, modifiers };
}

function product(
  id: string,
  categoryId: string,
  name: string,
  price: number,
  modifierGroupIds: string[],
  isSoldOut = false,
): Product {
  return {
    id,
    categoryId,
    name,
    price,
    photoUrl: `/menu/${id}.webp`,
    isActive: true,
    isSoldOut,
    modifierGroupIds,
  };
}

const milkCoffee = ["suhu", "ukuran", "gula", "tambahan-kopi"];

export const seedCatalog: Catalog = {
  categories: [
    { id: "kopi", name: "Kopi", sortOrder: 1, isActive: true },
    { id: "kopi-susu", name: "Kopi susu", sortOrder: 2, isActive: true },
    { id: "non-kopi", name: "Non-kopi", sortOrder: 3, isActive: true },
    { id: "teh", name: "Teh", sortOrder: 4, isActive: true },
    { id: "makanan", name: "Makanan", sortOrder: 5, isActive: true },
  ],
  modifierGroups: [
    group("suhu", "Suhu", true, 1, [
      ["Dingin", 0, true],
      ["Panas", 0],
    ]),
    group("ukuran", "Ukuran", true, 1, [
      ["Reguler", 0, true],
      ["Besar", 5000],
    ]),
    group("gula", "Gula", true, 1, [
      ["Gula normal", 0, true],
      ["Gula sedikit", 0],
      ["Tanpa gula", 0],
    ]),
    group("biji", "Biji kopi", true, 1, [
      ["Gayo", 0, true],
      ["Toraja", 3000],
      ["Kintamani", 4000],
    ]),
    group("tambahan-kopi", "Tambahan", false, 3, [
      ["Extra shot", 6000],
      ["Susu oat", 8000],
      ["Sirup vanila", 5000],
      ["Sirup karamel", 5000],
    ]),
    group("topping", "Topping", false, 2, [
      ["Boba", 5000],
      ["Cincau", 4000],
      ["Krim keju", 7000],
    ]),
    group("penyajian", "Penyajian", true, 1, [
      ["Dihangatkan", 0, true],
      ["Biasa", 0],
    ]),
    group("saus", "Saus", false, 2, [
      ["Sambal", 0],
      ["Mayones", 0],
      ["Keju leleh", 5000],
    ]),
  ],
  products: [
    product("espresso", "kopi", "Espresso", 15000, []),
    product("americano", "kopi", "Americano", 20000, [
      "suhu",
      "ukuran",
      "tambahan-kopi",
    ]),
    product("tubruk", "kopi", "Kopi tubruk", 14000, ["biji", "gula"]),
    product("v60", "kopi", "V60", 25000, ["biji", "suhu"]),
    product("cold-brew", "kopi", "Cold brew", 26000, ["ukuran"], true),
    product("gula-aren", "kopi-susu", "Kopi susu gula aren", 22000, milkCoffee),
    product("latte", "kopi-susu", "Cafe latte", 26000, milkCoffee),
    product("cappuccino", "kopi-susu", "Cappuccino", 26000, milkCoffee),
    product("mocha", "kopi-susu", "Mocha", 29000, milkCoffee),
    product("karamel", "kopi-susu", "Caramel macchiato", 31000, milkCoffee),
    product("cokelat", "non-kopi", "Cokelat", 24000, [
      "suhu",
      "ukuran",
      "gula",
      "topping",
    ]),
    product("matcha", "non-kopi", "Matcha latte", 27000, [
      "suhu",
      "ukuran",
      "gula",
      "topping",
    ]),
    product("red-velvet", "non-kopi", "Red velvet", 25000, [
      "suhu",
      "ukuran",
      "topping",
    ]),
    product("teh-tarik", "teh", "Teh tarik", 18000, ["suhu", "gula", "topping"]),
    product("teh-leci", "teh", "Es teh leci", 20000, ["ukuran", "gula"]),
    product("teh-melati", "teh", "Teh melati", 12000, ["suhu", "gula"]),
    product("croissant", "makanan", "Croissant mentega", 22000, ["penyajian"]),
    product("roti-bakar", "makanan", "Roti bakar cokelat keju", 20000, []),
    product("kentang", "makanan", "Kentang goreng", 18000, ["saus"]),
    product("pisang", "makanan", "Pisang goreng", 16000, [], true),
  ],
};

export const seedSettings: Settings = {
  storeName: "Ngopskuy",
  address: "Jl. Contoh No. 1, Jakarta",
  taxPercent: 10,
};

export const seedProfiles: Record<Role, Profile> = {
  kasir: { id: "demo-kasir", name: "Kasir demo", role: "kasir" },
  admin: { id: "demo-admin", name: "Admin demo", role: "admin" },
};
