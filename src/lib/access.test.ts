import { expect, it } from "vitest";
import { redirectFor } from "./access";

it("mengarahkan yang belum masuk ke login, kecuali di halaman login", () => {
  expect(redirectFor("/kasir", null)).toBe("/login");
  expect(redirectFor("/admin/menu", null)).toBe("/login");
  expect(redirectFor("/login-palsu", null)).toBe("/login");
  expect(redirectFor("/login", null)).toBeNull();
});

it("membuka halaman admin hanya untuk admin", () => {
  for (const path of ["/admin", "/admin/dashboard", "/admin/pengaturan"]) {
    expect(redirectFor(path, { role: "admin" })).toBeNull();
    expect(redirectFor(path, { role: "kasir" })).toBe("/kasir");
    // Akun tanpa profil
    expect(redirectFor(path, { role: null })).toBe("/kasir");
  }
  expect(redirectFor("/antrean", { role: "kasir" })).toBeNull();
});
