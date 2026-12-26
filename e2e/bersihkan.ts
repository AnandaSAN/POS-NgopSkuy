import { test as teardown } from "@playwright/test";
import { resetDemo, sessionOf } from "./bantuan";

teardown.use({ storageState: sessionOf("admin") });
teardown("kembalikan data demo", async ({ page }) => {
  await resetDemo(page);
});
