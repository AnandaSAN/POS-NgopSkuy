import { expect, it } from "vitest";
import { addMonths, completeRange, monthGrid, pickDay } from "./calendar";
import { formatDayRange } from "./format";

it("menyusun tanggal sesuai harinya, termasuk tahun kabisat", () => {
  // 1 Desember 2026 jatuh pada hari Selasa.
  const december = monthGrid("2026-12");
  expect(december.slice(0, 3)).toEqual([null, null, "2026-12-01"]);
  expect(december.at(-1)).toBe("2026-12-31");
  expect(monthGrid("2028-02").at(-1)).toBe("2028-02-29");
});

it("menggeser bulan melewati pergantian tahun", () => {
  expect(addMonths("2026-12", 1)).toBe("2027-01");
  expect(addMonths("2026-01", -1)).toBe("2025-12");
});

it("memilih rentang dengan dua ketukan", () => {
  const start = pickDay({ from: "2026-12-01", to: "2026-12-07" }, "2026-12-19");
  expect(start).toEqual({ from: "2026-12-19", to: null });
  expect(completeRange(start)).toEqual({ from: "2026-12-19", to: "2026-12-19" });
  expect(pickDay(start, "2026-12-25")).toEqual({
    from: "2026-12-19",
    to: "2026-12-25",
  });
  expect(pickDay(start, "2026-12-10")).toEqual({ from: "2026-12-10", to: null });
});

it("menulis rentang tanpa mengulang bulan dan tahun yang sama", () => {
  const text = (from: string, to: string) => formatDayRange({ from, to });
  expect(text("2026-12-25", "2026-12-25")).toBe("25 Des 2026");
  expect(text("2026-12-09", "2026-12-25")).toBe("9–25 Des 2026");
  expect(text("2026-11-26", "2026-12-25")).toBe("26 Nov – 25 Des 2026");
  expect(text("2026-12-26", "2027-01-02")).toBe("26 Des 2026 – 2 Jan 2027");
});
