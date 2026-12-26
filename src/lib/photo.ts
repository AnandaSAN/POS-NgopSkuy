/** Ukuran foto menu, sama dengan foto contoh. */
const WIDTH = 800;
const HEIGHT = 500;

/** Bagian tengah foto yang mengisi penuh ukuran menu. */
export function coverCrop(width: number, height: number) {
  const scale = Math.min(width / WIDTH, height / HEIGHT);
  const w = WIDTH * scale;
  const h = HEIGHT * scale;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}

/**
 * Memotong dan mengecilkan foto di browser, jadi foto kamera berukuran besar
 * tetap cepat dimuat di Kasir. Melempar kesalahan jika bukan gambar.
 */
export async function preparePhoto(file: Blob): Promise<Blob> {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d")!;
  // JPEG tidak punya transparansi, tanpa ini latarnya menjadi hitam.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const crop = coverCrop(image.width, image.height);
  context.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    WIDTH,
    HEIGHT,
  );
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Gagal memproses"))),
      "image/jpeg",
      0.85,
    ),
  );
}
