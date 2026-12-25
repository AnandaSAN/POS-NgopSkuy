/**
 * Id acak. crypto.randomUUID tidak tersedia saat aplikasi dibuka lewat
 * alamat IP lokal tanpa HTTPS, misalnya dari tablet di jaringan yang sama.
 */
export function createId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
