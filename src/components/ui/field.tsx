"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

interface FieldProps extends React.ComponentProps<"input"> {
  label: string;
  hint?: string;
  error?: string;
  /** Teks tetap di depan isian, misalnya "Rp". */
  prefix?: string;
  /** Label hanya untuk pembaca layar, misalnya di dalam baris daftar. */
  hideLabel?: boolean;
}

export function Field({
  label,
  hint,
  error,
  prefix,
  hideLabel = false,
  className,
  ...props
}: FieldProps) {
  const id = useId();
  const message = error ?? hint;
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={
          hideLabel ? "sr-only" : "mb-1.5 block text-sm font-semibold"
        }
      >
        {label}
      </label>
      <div
        className={cn(
          "flex h-11 items-center rounded-control border bg-surface focus-within:outline-3 focus-within:outline-offset-1",
          error
            ? "border-danger focus-within:outline-danger"
            : "border-line-strong focus-within:outline-brand",
        )}
      >
        {prefix && <span className="pl-3 text-muted">{prefix}</span>}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? `${id}-message` : undefined}
          className="h-full w-full min-w-0 rounded-control bg-transparent px-3 outline-none placeholder:text-muted"
          {...props}
        />
      </div>
      {message && (
        <p
          id={`${id}-message`}
          className={cn("mt-1.5 text-sm", error ? "text-danger" : "text-muted")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
