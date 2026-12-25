"use client";

import { useEffect, useState } from "react";
import { services } from ".";

type State<T> =
  | { status: "loading"; data: null }
  | { status: "ready"; data: T }
  | { status: "error"; data: null };

/**
 * Membaca data dari services dan memuat ulang saat berubah.
 * `query` harus stabil, misalnya `useService(services.getCatalog)`.
 */
export function useService<T>(query: () => Promise<T>): State<T> {
  const [state, setState] = useState<State<T>>({
    status: "loading",
    data: null,
  });

  useEffect(() => {
    let latest = 0;
    const load = () => {
      const current = ++latest;
      query().then(
        (data) => {
          if (current === latest) setState({ status: "ready", data });
        },
        () => {
          if (current === latest) setState({ status: "error", data: null });
        },
      );
    };
    load();
    const unsubscribe = services.subscribe(load);
    return () => {
      latest = -1;
      unsubscribe();
    };
  }, [query]);

  return state;
}
