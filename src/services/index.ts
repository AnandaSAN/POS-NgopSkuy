import type { PosServices } from "./contract";
import { createAuthServices } from "./supabase/auth";
import { getSupabase } from "./supabase/client";
import { createDataServices } from "./supabase/data";
import { createLiveUpdates } from "./supabase/live";

const live = createLiveUpdates(getSupabase);

export const services: PosServices = {
  ...createAuthServices(getSupabase, (profile) =>
    live.setSignedIn(profile !== null),
  ),
  ...createDataServices(getSupabase, live.announce),
  subscribe: live.subscribe,
};
