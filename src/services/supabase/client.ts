import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "@/lib/supabase-env";

/** Selalu mengembalikan klien yang sama di browser. */
export function getSupabase() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
