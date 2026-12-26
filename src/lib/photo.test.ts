import { expect, it } from "vitest";
import { coverCrop } from "./photo";

it("mengambil bagian tengah foto dengan perbandingan 8:5", () => {
  // Tegak 3000×4000: tinggi 3000 / 1,6 = 1875, sisa 2125 dibagi dua.
  expect(coverCrop(3000, 4000)).toEqual({
    x: 0,
    y: 1062.5,
    width: 3000,
    height: 1875,
  });
  // Lebar 2000×500: lebar 500 × 1,6 = 800, sisa 1200 dibagi dua.
  expect(coverCrop(2000, 500)).toEqual({
    x: 600,
    y: 0,
    width: 800,
    height: 500,
  });
});
