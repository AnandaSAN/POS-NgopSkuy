import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminPath, isPublicPath, redirectFor } from "@/lib/access";
import { supabaseEnv } from "@/lib/supabase-env";

/**
 * Memeriksa login dan peran sebelum halaman dikirim, sekaligus memperbarui
 * sesi. Datanya sendiri tetap dijaga aturan akses di database.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) return NextResponse.next();

  const { url, key } = supabaseEnv();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies, headers) {
        for (const { name, value } of cookies) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookies) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getClaims();
  // Supabase tidak terjangkau: halaman menampilkan pesan gagal memuat.
  // Kalau dialihkan, halaman login akan terus mengalihkan balik.
  if (error && isAuthRetryableFetchError(error)) return response;

  const userId = data?.claims.sub;
  let role = null;
  if (userId && isAdminPath(pathname)) {
    const profile = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();
    role = profile.data?.role ?? null;
  }

  const target = redirectFor(pathname, userId ? { role } : null);
  if (!target) return response;
  const redirect = NextResponse.redirect(new URL(target, request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // File di public dan hasil build tidak perlu diperiksa.
  matcher: ["/((?!_next/|.*\\.(?:svg|png|jpg|webp|ico)$).*)"],
};
