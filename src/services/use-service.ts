"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { services } from ".";

type State<T> =
  | { status: "loading"; data: null }
  | { status: "ready"; data: T }
  /** Data terakhir tetap ada jika yang gagal hanya pembaruannya. */
  | { status: "error"; data: T | null };

/**
 * Membaca data dari services dan memuat ulang saat berubah.
 * `query` harus stabil, misalnya `useService(services.getCatalog)`.
 */
export function useService<T>(
  query: () => Promise<T>,
): State<T> & { retry: () => void } {
  const [state, setState] = useState<State<T>>({
    status: "loading",
    data: null,
  });
  const reload = useRef(() => {});

  useEffect(() => {
    let latest = 0;
    // Data dari query sebelumnya, misalnya tanggal lain, tidak boleh dipakai.
    let hasLoaded = false;
    const load = () => {
      const current = ++latest;
      query().then(
        (data) => {
          if (current !== latest) return;
          hasLoaded = true;
          setState({ status: "ready", data });
        },
        () => {
          if (current !== latest) return;
          setState(({ data }) => ({
            status: "error",
            data: hasLoaded ? data : null,
          }));
        },
      );
    };
    reload.current = load;
    load();
    const unsubscribe = services.subscribe(load);
    return () => {
      latest = -1;
      unsubscribe();
    };
  }, [query]);

  const retry = useCallback(() => {
    setState((current) =>
      current.data === null ? { status: "loading", data: null } : current,
    );
    reload.current();
  }, []);

  return { ...state, retry };
}
