/** Kedua nilai ini memang boleh terlihat di browser, lihat .env.example. */
export function supabaseEnv(): { url: string; key: string } {
  // Ditulis lengkap karena Next.js mengganti nama ini saat build.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Isi .env.local dulu, contohnya di .env.example.");
  }
  return { url, key };
}
