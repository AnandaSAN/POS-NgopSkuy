import { expect, it } from "vitest";
import { formatRupiah, toDayKey } from "./format";

it("menulis rupiah tanpa desimal", () => {
  expect(formatRupiah(27500)).toBe("Rp27.500");
  expect(formatRupiah(0)).toBe("Rp0");
  expect(formatRupiah(-5000)).toBe("-Rp5.000");
});

it("berganti hari pada tengah malam WIB, bukan UTC", () => {
  expect(toDayKey("2026-12-25T16:59:00Z")).toBe("2026-12-25");
  expect(toDayKey("2026-12-25T17:00:00Z")).toBe("2026-12-26");
});
