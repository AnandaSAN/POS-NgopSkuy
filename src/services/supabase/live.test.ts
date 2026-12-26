import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, expect, it, vi } from "vitest";
import { createLiveUpdates } from "./live";

function setup() {
  const channels: { signal: () => void; status: () => void }[] = [];
  const removeChannel = vi.fn(async () => "ok");
  const client = {
    auth: { onAuthStateChange: vi.fn() },
    realtime: { setAuth: async () => {} },
    removeChannel,
    channel: () => {
      const handlers = { signal: () => {}, status: () => {} };
      channels.push(handlers);
      return {
        on: (_type: string, _filter: object, handler: () => void) =>
          (handlers.signal = handler),
        subscribe: (handler: () => void) => (handlers.status = handler),
      };
    },
  } as unknown as SupabaseClient;
  const live = createLiveUpdates(() => client);
  const onChange = vi.fn();
  const unsubscribe = live.subscribe(onChange);
  return { live, channels, onChange, unsubscribe, removeChannel };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", { addEventListener: vi.fn() });
  vi.stubGlobal("document", { addEventListener: vi.fn() });
});

it("memuat ulang sekali untuk beberapa sinyal yang berdekatan", async () => {
  const { live, channels, onChange, unsubscribe } = setup();
  live.setSignedIn(true);
  await vi.runAllTimersAsync();
  channels[0].signal();
  channels[0].signal();
  await vi.runAllTimersAsync();
  expect(onChange).toHaveBeenCalledTimes(1);

  unsubscribe();
  channels[0].signal();
  await vi.runAllTimersAsync();
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("memuat ulang setiap kali koneksi putus atau tersambung lagi", async () => {
  const { live, channels, onChange } = setup();
  live.setSignedIn(true);
  await vi.runAllTimersAsync();
  channels[0].status();
  await vi.runAllTimersAsync();
  channels[0].status();
  await vi.runAllTimersAsync();
  expect(onChange).toHaveBeenCalledTimes(2);
});

it("membuka satu kanal per login dan menutupnya saat keluar", async () => {
  const { live, channels, onChange, removeChannel } = setup();
  live.setSignedIn(true);
  live.setSignedIn(true);
  await vi.runAllTimersAsync();
  expect(channels).toHaveLength(1);

  live.setSignedIn(false);
  channels[0].status();
  live.setSignedIn(true);
  await vi.runAllTimersAsync();
  expect(removeChannel).toHaveBeenCalledTimes(1);
  expect(channels).toHaveLength(2);
  expect(onChange).not.toHaveBeenCalled();
});
