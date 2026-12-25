import { describe, expect, it } from "vitest";
import { formatPercent } from "./format";
import { parsePercent, validateSettings } from "./settings";

it("membaca persen dengan koma atau titik, dan menolak yang tidak sah", () => {
  expect(parsePercent("11,5")).toBe(11.5);
  expect(parsePercent(" 11.25 ")).toBe(11.25);
  expect(parsePercent("0")).toBe(0);
  for (const text of ["", "abc", "-5", "1,234", "10%", "1,"]) {
    expect(parsePercent(text), text).toBeNull();
  }
  expect(formatPercent(11.5)).toBe("11,5%");
});

describe("validateSettings", () => {
  const valid = { storeName: "Ngopskuy", address: "", taxPercent: 10 };

  it("menerima pajak 0 sampai 100 dan alamat kosong", () => {
    for (const taxPercent of [0, 11.5, 100]) {
      expect(validateSettings({ ...valid, taxPercent })).toEqual({});
    }
  });
  it("menolak nama kosong serta pajak kosong atau di atas 100", () => {
    expect(validateSettings({ ...valid, storeName: " " })).toHaveProperty(
      "storeName",
    );
    for (const taxPercent of [null, 100.01]) {
      expect(validateSettings({ ...valid, taxPercent })).toHaveProperty(
        "taxPercent",
      );
    }
  });
});
