import { expect, test } from "@playwright/test";
import {
  cartOf,
  dialogOf,
  menuOf,
  openDevice,
  sessionOf,
  unique,
} from "../bantuan";

test.use({ storageState: sessionOf("admin") });

test("F2 dan F3: menu dan varian baru sampai ke Kasir", async ({
  page,
  browser,
}) => {
  const category = unique("Kategori");
  const group = unique("Rasa");
  const product = unique("Menu");
  const kasir = await openDevice(browser, "kasir", "/kasir");
  const tile = menuOf(kasir).getByRole("button", { name: new RegExp(product) });
  const save = () => dialogOf(page).getByRole("button", { name: "Simpan" });

  await page.goto("/admin/menu");
  await page.getByText("Kategori", { exact: true }).first().click();
  await page.getByRole("button", { name: "Tambah kategori" }).click();
  await dialogOf(page).getByLabel("Nama kategori").fill(category);
  await save().click();
  await expect(page.getByText(`Kategori ${category} disimpan`)).toBeVisible();

  // Wajib, tunggal, tanpa pilihan bawaan
  await page.getByText("Varian", { exact: true }).first().click();
  await page.getByRole("button", { name: "Tambah varian" }).click();
  await dialogOf(page).getByLabel("Nama varian").fill(group);
  await dialogOf(page).getByLabel("Nama pilihan 1").fill("Manis");
  await dialogOf(page).getByLabel("Nama pilihan 2").fill("Pedas");
  await dialogOf(page).getByLabel("Tambahan harga Pedas").fill("2500");
  await save().click();
  await expect(page.getByText(`Varian ${group} disimpan`)).toBeVisible();

  await page.getByText("Menu", { exact: true }).nth(1).click();
  await page.getByRole("button", { name: "Tambah menu" }).click();
  await dialogOf(page).getByLabel("Nama menu").fill(product);
  await dialogOf(page).getByLabel("Kategori").selectOption({ label: category });
  await dialogOf(page).getByLabel("Harga").fill("10000");
  await dialogOf(page).getByRole("checkbox", { name: new RegExp(group) }).check();
  await save().click();
  await expect(page.getByText(`${product} disimpan`)).toBeVisible();

  // Kasir harus memilih dulu: 10.000 + 2.500, pajak 1.250
  await tile.click();
  const add = dialogOf(kasir).getByRole("button", { name: /^Tambah Rp/ });
  await expect(add).toBeDisabled();
  await dialogOf(kasir).getByText("Pedas").click();
  await add.click();
  await expect(
    cartOf(kasir).getByRole("button", { name: "Bayar Rp13.750" }),
  ).toBeEnabled();

  // Habis: tidak bisa dipesan, termasuk yang sudah di keranjang
  await page.getByRole("button", { name: `Tandai ${product} habis` }).click();
  await expect(tile).toBeDisabled();
  await expect(
    cartOf(kasir).getByRole("button", { name: /^Bayar/ }),
  ).toBeDisabled();

  // Kasir boleh menandainya tersedia lagi
  await kasir.getByRole("button", { name: "Atur habis" }).click();
  await tile.click();
  await expect(tile).toHaveAttribute("aria-pressed", "false");
  await kasir.getByRole("button", { name: "Selesai" }).click();
  await expect(tile).toBeEnabled();

  await page
    .getByRole("button", { name: `Ubah ${product}`, exact: true })
    .click();
  await dialogOf(page).getByText("Nonaktif", { exact: true }).click();
  await save().click();
  await expect(tile).toHaveCount(0);
});
