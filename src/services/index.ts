import type { PosServices } from "./contract";
import { mockServices, setMockRole } from "./mock";
import { createAuthServices } from "./supabase/auth";
import { getSupabase } from "./supabase/client";

// Login sudah memakai Supabase. Sisanya menyusul satu per satu di tahap 5.
export const services: PosServices = {
  ...mockServices,
  ...createAuthServices(getSupabase, (profile) =>
    setMockRole(profile?.role ?? null),
  ),
};
