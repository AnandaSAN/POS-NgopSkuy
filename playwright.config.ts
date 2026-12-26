import { defineConfig } from "@playwright/test";

/** Isi E2E_BASE_URL untuk menguji versi publik. */
const publicUrl = process.env.E2E_BASE_URL;
const localUrl = "http://localhost:3100";

// PERINGATAN: uji ini mengosongkan database lalu mengisinya dengan data demo.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  reporter: "list",
  use: {
    baseURL: publicUrl ?? localUrl,
    // Memakai Chrome yang sudah terpasang, jadi tidak perlu mengunduh browser.
    channel: "chrome",
    viewport: { width: 1024, height: 768 },
    locale: "id-ID",
    trace: "retain-on-failure",
  },
  webServer: publicUrl
    ? undefined
    : { command: "npm run start -- -p 3100", url: `${localUrl}/login` },
  projects: [
    { name: "siapkan", testMatch: "siapkan.ts", teardown: "bersihkan" },
    { name: "bersihkan", testMatch: "bersihkan.ts" },
    { name: "alur", testMatch: "alur/*.spec.ts", dependencies: ["siapkan"] },
    // Mengubah pajak dan menghitung omzet, jadi tidak boleh bersamaan.
    {
      name: "toko",
      testMatch: "toko.spec.ts",
      dependencies: ["alur"],
      fullyParallel: false,
    },
  ],
});
