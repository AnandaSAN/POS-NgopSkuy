"use client";

import { useSyncExternalStore } from "react";

const STEP_MS = 15_000;

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, STEP_MS);
  return () => clearInterval(timer);
}

/** Waktu sekarang yang diperbarui berkala. Null saat dirender di server. */
export function useNow(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / STEP_MS) * STEP_MS,
    () => null,
  );
}
