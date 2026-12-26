import { test as setup } from "@playwright/test";
import { resetDemo, sessionOf } from "./bantuan";

setup("masuk sebagai kasir", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Demo kasir" }).click();
  await page.waitForURL("**/kasir");
  await page.context().storageState({ path: sessionOf("kasir") });
});

setup("masuk sebagai admin dan kembalikan data demo", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Demo admin" }).click();
  await page.waitForURL("**/kasir");
  await page.context().storageState({ path: sessionOf("admin") });
  await resetDemo(page);
});
