import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";

/** Satu simpanan bisa mengubah beberapa tabel, jadi sinyalnya digabung. */
const COALESCE_MS = 100;
/** Sama dengan topik di fungsi database private.announce_change. */
const TOPIC = "pos";

/**
 * Memberi tahu halaman bahwa data mungkin berubah: dari perangkat lain, dari
 * perangkat ini, atau karena ada yang terlewat selama koneksi terputus.
 */
export function createLiveUpdates(getClient: () => SupabaseClient) {
  const listeners = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let channel: RealtimeChannel | null = null;
  let isWatching = false;
  /** Kanal lama harus benar-benar tertutup sebelum topiknya dibuka lagi. */
  let closing: Promise<unknown> = Promise.resolve();

  function announce() {
    timer ??= setTimeout(() => {
      timer = undefined;
      listeners.forEach((notify) => notify());
    }, COALESCE_MS);
  }

  function watchBrowser() {
    if (isWatching) return;
    isWatching = true;
    // Masuk dan keluar, termasuk dari tab lain.
    getClient().auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") announce();
    });
    window.addEventListener("online", announce);
    window.addEventListener("offline", announce);
    // Tablet yang baru dinyalakan lagi bisa ketinggalan sinyal.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") announce();
    });
  }

  let isSignedIn = false;

  async function open() {
    await closing;
    if (!isSignedIn || channel) return;
    const client = getClient();
    const opened = client.channel(TOPIC, { config: { private: true } });
    channel = opened;
    opened.on("broadcast", { event: "changed" }, announce);
    await client.realtime.setAuth();
    if (channel !== opened) return;
    // Saat tersambung, muat ulang yang terlewat. Saat terputus, pemuatan yang
    // gagal membuat halaman memberi tahu bahwa datanya mungkin sudah lama.
    opened.subscribe(() => {
      if (channel === opened) announce();
    });
  }

  return {
    announce,
    /** Kanal hanya untuk pegawai, jadi dibuka setelah masuk. */
    setSignedIn(next: boolean) {
      if (next === isSignedIn) return;
      isSignedIn = next;
      if (next) {
        void open();
      } else if (channel) {
        const closed = channel;
        channel = null;
        closing = getClient().removeChannel(closed);
      }
    },
    subscribe(onChange: () => void) {
      watchBrowser();
      listeners.add(onChange);
      return () => {
        listeners.delete(onChange);
      };
    },
  };
}
