import {
  isAuthRetryableFetchError,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { SignInError, type PosServices } from "@/services/contract";
import type { Profile } from "@/types";

type AuthServices = Pick<PosServices, "getProfile" | "signIn" | "signOut">;

const signInMessages: Record<string, string> = {
  invalid_credentials: "Email atau kata sandi salah.",
  over_request_rate_limit: "Terlalu banyak percobaan. Tunggu sebentar.",
};

/**
 * `onProfile` dipanggil setiap kali pengguna yang masuk diketahui, supaya
 * bagian yang masih memakai data contoh mengikuti peran aslinya.
 */
export function createAuthServices(
  getClient: () => SupabaseClient,
  onProfile: (profile: Profile | null) => void,
): AuthServices {
  // Disimpan karena getProfile dipanggil ulang setiap kali data berubah.
  let known: Profile | null = null;

  function remember(profile: Profile | null): Profile | null {
    known = profile;
    onProfile(profile);
    return profile;
  }

  async function loadProfile(userId: string): Promise<Profile | null> {
    if (known?.id === userId) return known;
    const { data, error } = await getClient()
      .from("profiles")
      .select("id, name, role")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  return {
    async getProfile() {
      const { data, error } = await getClient().auth.getSession();
      // Koneksi putus bukan berarti sesinya berakhir.
      if (error && isAuthRetryableFetchError(error)) throw error;
      const userId = data.session?.user.id;
      return remember(userId ? await loadProfile(userId) : null);
    },
    async signIn(email, password) {
      const { auth } = getClient();
      const { data, error } = await auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        const message = signInMessages[error.code ?? ""];
        throw message ? new SignInError(message) : error;
      }
      const profile = await loadProfile(data.user.id);
      if (!profile) {
        await auth.signOut({ scope: "local" });
        throw new SignInError("Akun ini belum diberi peran. Hubungi admin.");
      }
      remember(profile);
    },
    async signOut() {
      // Hanya perangkat ini, karena satu akun bisa dipakai di kasir dan barista.
      const { error } = await getClient().auth.signOut({ scope: "local" });
      if (error) throw error;
      remember(null);
    },
  };
}
