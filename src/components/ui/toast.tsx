"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Tone = "success" | "error";
interface Toast {
  id: number;
  tone: Tone;
  message: string;
}

const DURATION_MS = 4000;
const ToastContext = createContext<((message: string, tone?: Tone) => void) | null>(
  null,
);

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast harus dipakai di dalam ToastProvider");
  return show;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const show = useCallback((message: string, tone: Tone = "success") => {
    const id = nextId.current++;
    setToasts((current) => [...current.slice(-2), { id, tone, message }]);
    setTimeout(
      () => setToasts((current) => current.filter((t) => t.id !== id)),
      DURATION_MS,
    );
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4"
      >
        {toasts.map(({ id, tone, message }) => {
          const Icon = tone === "error" ? CircleAlert : CircleCheck;
          return (
            <p
              key={id}
              className={cn(
                "flex items-center gap-3 rounded-control px-4 py-3 text-sm font-semibold text-white shadow-lg",
                tone === "error" ? "bg-danger" : "bg-ink",
              )}
            >
              <Icon aria-hidden className="size-5 shrink-0" />
              {message}
            </p>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
