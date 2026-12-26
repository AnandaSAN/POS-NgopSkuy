import { expect, type Browser, type Page } from "@playwright/test";

export type Role = "kasir" | "admin";
export const sessionOf = (role: Role) => `e2e/.auth/${role}.json`;

/** Nama unik, supaya uji yang berjalan bersamaan tidak saling tertukar. */
export const unique = (name: string) =>
  `${name} ${Math.random().toString(36).slice(2, 7)}`;

/** Browser terpisah seperti perangkat lain: cookie dan penyimpanannya sendiri. */
export async function openDevice(browser: Browser, role: Role, path: string) {
  const context = await browser.newContext({ storageState: sessionOf(role) });
  const page = await context.newPage();
  await page.goto(path);
  return page;
}

export const menuOf = (page: Page) =>
  page.getByRole("region", { name: "Menu", exact: true });
export const cartOf = (page: Page) =>
  page.getByRole("region", { name: "Keranjang" });
export const dialogOf = (page: Page) => page.getByRole("dialog");

export async function addEspresso(page: Page) {
  await menuOf(page).getByRole("button", { name: /Espresso/ }).click();
}

export async function payExact(page: Page) {
  await cartOf(page).getByRole("button", { name: /^Bayar/ }).click();
  await dialogOf(page).getByRole("button", { name: "Uang pas" }).click();
  await expect(dialogOf(page).getByRole("heading")).toHaveText(/lunas/);
}

export async function resetDemo(page: Page) {
  await page.goto("/admin/pengaturan");
  await page.getByRole("button", { name: "Kembalikan data demo" }).click();
  await page.getByRole("button", { name: "Hapus dan kembalikan" }).click();
  await expect(page.getByText("Data demo dikembalikan")).toBeVisible({
    timeout: 15_000,
  });
}
