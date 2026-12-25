const SIZE = 21;

/** Kotak penanda di tiga sudut, seperti QR sungguhan. */
function finderCell(x: number, y: number): boolean | null {
  for (const [left, top] of [
    [0, 0],
    [SIZE - 7, 0],
    [0, SIZE - 7],
  ]) {
    const dx = x - left;
    const dy = y - top;
    if (dx < -1 || dy < -1 || dx > 7 || dy > 7) continue;
    const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
    return ring === 3 || ring <= 1;
  }
  return null;
}

/** Hanya gambar. Sengaja tidak berisi data pembayaran apa pun. */
export function SimulatedQr({ seed }: { seed: string }) {
  let state = 7;
  for (const char of seed) state = (state * 31 + char.charCodeAt(0)) % 2147483647;

  let path = "";
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      state = (state * 48271) % 2147483647;
      if (finderCell(x, y) ?? state % 2 === 0) path += `M${x} ${y}h1v1h-1z`;
    }
  }
  return (
    <svg
      viewBox={`-1 -1 ${SIZE + 2} ${SIZE + 2}`}
      role="img"
      aria-label="Kode QRIS simulasi"
      shapeRendering="crispEdges"
      className="size-48 rounded-control border border-line"
    >
      <path d={path} />
    </svg>
  );
}
