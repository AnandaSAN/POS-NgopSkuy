import {
  AuthApiError,
  AuthRetryableFetchError,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { SignInError } from "@/services/contract";
import { createAuthServices } from "./auth";

const kasir = { id: "u1", name: "Kasir demo", role: "kasir" };

function setup({
  profile = kasir as typeof kasir | null,
  signInError = null as Error | null,
  sessionError = null as Error | null,
} = {}) {
  let session: { user: { id: string } } | null = null;
  const maybeSingle = vi.fn(async () => ({ data: profile, error: null }));
  const signOut = vi.fn(async () => {
    session = null;
    return { error: null };
  });
  const client = {
    auth: {
      getSession: async () => ({ data: { session }, error: sessionError }),
      signInWithPassword: async () => {
        if (signInError) return { data: { user: null }, error: signInError };
        session = { user: { id: "u1" } };
        return { data: session, error: null };
      },
      signOut,
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle }) }) }),
  } as unknown as SupabaseClient;
  const onProfile = vi.fn();
  const services = createAuthServices(() => client, onProfile);
  return { services, onProfile, maybeSingle, signOut };
}

describe("login Supabase", () => {
  it("mengenali peran setelah masuk dan melupakannya setelah keluar", async () => {
    const { services, onProfile, maybeSingle, signOut } = setup();
    expect(await services.getProfile()).toBeNull();
    await services.signIn("kasir@ngopskuy.test", "x");
    expect(await services.getProfile()).toEqual(kasir);
    expect(onProfile).toHaveBeenLastCalledWith(kasir);
    expect(maybeSingle).toHaveBeenCalledTimes(1);

    await services.signOut();
    // Perangkat lain dengan akun yang sama tidak ikut keluar.
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(await services.getProfile()).toBeNull();
    expect(onProfile).toHaveBeenLastCalledWith(null);
  });

  it("membedakan kata sandi salah dari koneksi putus", async () => {
    const wrong = setup({
      signInError: new AuthApiError("x", 400, "invalid_credentials"),
    });
    await expect(wrong.services.signIn("a", "b")).rejects.toThrow(/salah/);
    const offline = setup({ signInError: new AuthRetryableFetchError("x", 0) });
    await expect(offline.services.signIn("a", "b")).rejects.not.toBeInstanceOf(
      SignInError,
    );
  });

  it("menolak akun tanpa profil dan mengeluarkannya lagi", async () => {
    const { services, signOut } = setup({ profile: null });
    await expect(services.signIn("a", "b")).rejects.toThrow(/peran/);
    expect(signOut).toHaveBeenCalled();
  });

  it("tidak menganggap koneksi putus sebagai sesi berakhir", async () => {
    const { services, onProfile } = setup({
      sessionError: new AuthRetryableFetchError("x", 0),
    });
    await expect(services.getProfile()).rejects.toThrow();
    expect(onProfile).not.toHaveBeenCalled();
  });
});
