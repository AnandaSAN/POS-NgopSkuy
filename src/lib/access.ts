import type { Role } from "@/types";

/** Halaman yang boleh dibuka tanpa login. */
const PUBLIC_PATHS = ["/login", "/komponen"];

function isWithin(pathname: string, base: string): boolean {
  return pathname === base || pathname.startsWith(`${base}/`);
}

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((base) => isWithin(pathname, base));
}

export function isAdminPath(pathname: string): boolean {
  return isWithin(pathname, "/admin");
}

/** Tujuan pengalihan, atau null jika halaman boleh dibuka. */
export function redirectFor(
  pathname: string,
  user: { role: Role | null } | null,
): string | null {
  if (isPublicPath(pathname)) return null;
  if (!user) return "/login";
  return isAdminPath(pathname) && user.role !== "admin" ? "/kasir" : null;
}
