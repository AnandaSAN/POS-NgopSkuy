import { expect, test } from "@playwright/test";
import {
  addEspresso,
  cartOf,
  dialogOf,
  menuOf,
  openDevice,
  payExact,
  sessionOf,
  unique,
} from "../bantuan";

test.use({ storageState: sessionOf("kasir") });

test("halaman Kasir siap dipakai dalam 3 detik", async ({ page }) => {
  const start = Date.now();
  await page.goto("/kasir");
  await expect(
    menuOf(page).getByRole("button", { name: /Cafe latte/ }),
  ).toBeVisible();
  const elapsed = Date.now() - start;
  console.log(`Kasir siap dalam ${elapsed} md`);
  expect(elapsed).toBeLessThan(3000);
});

test("F7: menu bervarian lunas dalam 4 ketukan, ketuk ganda tetap satu", async ({
  page,
}) => {
  const name = unique("Ganda");
  await page.goto("/kasir");
  await page.getByLabel("Nama pelanggan").fill(name);

  await menuOf(page).getByRole("button", { name: /Cafe latte/ }).click();
  await dialogOf(page).getByRole("button", { name: /^Tambah Rp/ }).click();
  await cartOf(page).getByRole("button", { name: /^Bayar/ }).click();
  await dialogOf(page).getByRole("button", { name: "Uang pas" }).dblclick();
  // 26.000 + pajak 10%
  await expect(dialogOf(page).getByRole("heading")).toHaveText(/lunas/);
  await expect(dialogOf(page)).toContainText("Rp28.600");

  await page.goto("/riwayat");
  await expect(page.getByRole("row", { name: new RegExp(name) })).toHaveCount(1);
});

test("F3–F10: varian, diskon, tunai, struk, antrean, riwayat", async ({
  page,
  browser,
}) => {
  const name = unique("Alur");
  const barista = await openDevice(browser, "kasir", "/antrean");
  const queue = (column: string) =>
    barista
      .getByRole("region", { name: column })
      .getByRole("listitem")
      .filter({ hasText: name });
  await expect(barista.getByRole("region", { name: "Baru" })).toContainText(
    /menit|Baru saja/,
  );

  await page.addInitScript(() => {
    window.print = () => document.body.setAttribute("data-printed", "ya");
  });
  await page.goto("/kasir");
  await menuOf(page).getByRole("button", { name: /Cafe latte/ }).click();
  const variant = dialogOf(page);
  await variant.getByText("Besar").click();
  await variant.getByText("Susu oat").click();
  await variant.getByLabel("Catatan untuk barista").fill("es sedikit");
  await variant.getByRole("button", { name: /^Tambah Rp39\.000/ }).click();

  // F4: jumlah dan hapus
  const cart = cartOf(page);
  await cart.getByRole("button", { name: "Tambah Cafe latte" }).click();
  await addEspresso(page);
  await cart.getByRole("button", { name: "Hapus Espresso" }).click();
  await expect(cart.getByText("Espresso")).toHaveCount(0);

  // F6: tidak boleh melebihi subtotal, lalu 10%
  await cart.getByRole("button", { name: "Tambah diskon" }).click();
  await dialogOf(page).getByText("Rupiah", { exact: true }).click();
  await dialogOf(page).getByLabel("Besar diskon").fill("78001");
  await expect(
    dialogOf(page).getByRole("button", { name: "Simpan" }),
  ).toBeDisabled();
  await dialogOf(page).getByText("Persen", { exact: true }).click();
  await dialogOf(page).getByLabel("Besar diskon (%)").fill("10");
  await dialogOf(page).getByRole("button", { name: "Simpan" }).click();

  // (26.000 + 5.000 + 8.000) × 2 = 78.000, diskon 7.800, pajak 7.020
  await expect(cart).toContainText("Rp78.000");
  await expect(cart).toContainText("-Rp7.800");
  await expect(cart).toContainText("Rp7.020");
  await page.getByLabel("Nama pelanggan").fill(name);
  await cart.getByRole("button", { name: "Bayar Rp77.220" }).click();

  // F7: uang kurang ditolak, kembalian 22.780
  const payment = dialogOf(page);
  const received = payment.getByLabel("Atau isi uang yang diterima");
  await received.fill("77219");
  await expect(payment.getByText("Kurang Rp1", { exact: true })).toBeVisible();
  const accept = payment.getByRole("button", { name: "Terima pembayaran" });
  await expect(accept).toBeDisabled();
  await received.fill("100000");
  await accept.click();

  // F8
  const receipt = dialogOf(page);
  await expect(receipt.getByRole("heading")).toHaveText(/lunas/);
  // F9: perangkat barista dalam 2 detik
  await expect(queue("Baru").first()).toBeVisible({ timeout: 2000 });
  const number = (await receipt.getByRole("heading").innerText()).match(
    /\d+/,
  )![0];
  for (const text of ["Besar", "Diskon 10%", "Rp77.220", "Tunai", "Rp22.780"]) {
    await expect(receipt).toContainText(text);
  }
  await receipt.getByRole("button", { name: "Cetak struk" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-printed", "ya");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-root")).toContainText(`Pesanan ${number}`);
  await expect(page.locator(".print-root")).toBeVisible();
  await page.emulateMedia({ media: null });
  await receipt.getByRole("button", { name: "Pesanan baru" }).click();
  await expect(cart).toContainText("Ketuk menu untuk menambahkannya");

  await expect(queue("Baru").first()).toContainText("es sedikit");
  await barista
    .getByRole("button", { name: `Mulai pesanan ${number}` })
    .click();
  await expect(queue("Diproses").first()).toBeVisible();
  await barista
    .getByRole("button", { name: `Selesaikan pesanan ${number}` })
    .click();
  await expect(queue("Selesai").first()).toBeVisible();

  // F10: kasir hanya hari ini
  await page.goto("/riwayat");
  await expect(page.getByLabel("Dari tanggal")).toHaveCount(0);
  await page.getByLabel("Nomor pesanan").fill(number);
  const row = page.getByRole("row", { name: new RegExp(name) });
  await expect(row).toContainText("Selesai");
  await row.getByRole("button").click();
  await expect(dialogOf(page)).toContainText("Rp77.220");
});

test("F5 dan F7: dine-in wajib nomor meja, bayar QRIS", async ({ page }) => {
  const table = unique("M").slice(0, 10);
  await page.goto("/kasir");
  await addEspresso(page);
  await page.getByText("Dine-in", { exact: true }).click();
  await cartOf(page).getByRole("button", { name: /^Bayar/ }).click();
  await expect(page.getByText("Isi nomor meja dulu")).toBeVisible();
  await expect(dialogOf(page)).toHaveCount(0);
  await page.getByLabel("Nomor meja").fill(table);
  await cartOf(page).getByRole("button", { name: /^Bayar/ }).click();
  await dialogOf(page).getByText("QRIS", { exact: true }).click();
  await dialogOf(page)
    .getByRole("button", { name: "Pembayaran sudah masuk" })
    .click();
  await expect(dialogOf(page)).toContainText(`Dine-in, meja ${table}`);
  await expect(dialogOf(page)).toContainText("QRIS");
});

test("F9: pesanan selama koneksi barista putus tetap muncul", async ({
  page,
  browser,
}) => {
  const name = unique("Putus");
  const barista = await openDevice(browser, "kasir", "/antrean");
  const fresh = barista.getByRole("region", { name: "Baru" });
  await expect(fresh).toContainText(/menit|Baru saja/);
  await barista.context().setOffline(true);
  await expect(barista.getByText(/Antrean gagal diperbarui/)).toBeVisible();

  await page.goto("/kasir");
  await page.getByLabel("Nama pelanggan").fill(name);
  await addEspresso(page);
  await payExact(page);
  await expect(fresh).not.toContainText(name);

  await barista.context().setOffline(false);
  await expect(fresh).toContainText(name, { timeout: 15_000 });
  await expect(barista.getByText(/Antrean gagal diperbarui/)).toHaveCount(0);
});
