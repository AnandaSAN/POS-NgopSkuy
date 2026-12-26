import { expect, test } from "@playwright/test";
import { sessionOf } from "../bantuan";

test("F1: kata sandi salah ditolak, lalu masuk dan keluar", async ({ page }) => {
  await page.goto("/kasir");
  await expect(page).toHaveURL(/login/);
  await page.getByLabel("Email").fill("bukan-akun@ngopskuy.test");
  await page.getByLabel("Kata sandi").fill("salah");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByText("Email atau kata sandi salah.")).toBeVisible();

  await page.getByRole("button", { name: "Demo kasir" }).click();
  await expect(page).toHaveURL(/kasir/);
  await page.getByRole("button", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/login/);
  await page.goto("/kasir");
  await expect(page).toHaveURL(/login/);
});

test.describe("sebagai kasir", () => {
  test.use({ storageState: sessionOf("kasir") });
  test("F1: halaman admin tidak bisa dibuka kasir", async ({ page }) => {
    for (const path of ["dashboard", "menu", "pengaturan"]) {
      await page.goto(`/admin/${path}`);
      await expect(page).toHaveURL(/\/kasir$/);
    }
    await expect(page.getByText("Kasir demo")).toBeVisible();
    await expect(page.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
  });
});
