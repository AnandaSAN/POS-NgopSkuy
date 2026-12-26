import { expect, test, type Page } from "@playwright/test";
import {
  addEspresso,
  cartOf,
  dialogOf,
  payExact,
  sessionOf,
  unique,
} from "./bantuan";

test.use({ storageState: sessionOf("admin") });

async function readToday(page: Page) {
  await page.goto("/admin/dashboard");
  await page.getByText("Hari ini", { exact: true }).click();
  await expect(page.getByText("Omzet per jam")).toBeVisible();
  const text = await page.getByRole("main").innerText();
  const numberAfter = (label: RegExp) =>
    Number(text.match(label)![1].replaceAll(".", ""));
  return {
    revenue: numberAfter(/tanpa pajak\)\s+Rp([\d.]+)/),
    count: numberAfter(/Jumlah transaksi\s+([\d.]+)/),
  };
}

test("F10–F12: dashboard, riwayat admin, dan pajak baru", async ({ page }) => {
  const oldName = unique("Lama");
  const before = await readToday(page);
  await page.goto("/kasir");
  await page.getByLabel("Nama pelanggan").fill(oldName);
  await addEspresso(page);
  await payExact(page); // 15.000 + pajak 10% = 16.500
  const after = await readToday(page);
  expect(after).toEqual({
    revenue: before.revenue + 15_000,
    count: before.count + 1,
  });

  await page.goto("/admin/pengaturan");
  await page.getByLabel("Nama toko").fill("Toko uji");
  await page.getByLabel("Pajak (%)").fill("11,5");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("Pengaturan disimpan")).toBeVisible();

  // 15.000 × 11,5% = 1.725
  await page.goto("/kasir");
  await addEspresso(page);
  await expect(cartOf(page)).toContainText("Pajak 11,5%");
  await expect(
    cartOf(page).getByRole("button", { name: "Bayar Rp16.725" }),
  ).toBeVisible();
  await payExact(page);
  await expect(dialogOf(page)).toContainText("Toko uji");

  // Transaksi lama tetap, dan admin bisa melihat hari sebelumnya
  await page.goto("/riwayat");
  await expect(
    page.getByRole("row", { name: new RegExp(oldName) }),
  ).toContainText("Rp16.500");
  const rows = page.getByRole("row");
  const todayOnly = await rows.count();
  await page.getByLabel("Dari tanggal").fill("2020-01-01");
  await expect.poll(() => rows.count()).toBeGreaterThan(todayOnly);
});
