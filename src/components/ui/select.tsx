"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { cn } from "@/lib/cn";

interface SelectProps extends React.ComponentProps<"select"> {
  label: string;
  error?: string;
}

/** Pasangan Field untuk memilih dari daftar. */
export function Select({
  label,
  error,
  className,
  children,
  ...props
}: SelectProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-message` : undefined}
          className={cn(
            "h-11 w-full appearance-none rounded-control border bg-surface pr-10 pl-3",
            error ? "border-danger" : "border-line-strong",
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-3 right-3 size-5 text-muted"
        />
      </div>
      {error && (
        <p id={`${id}-message`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
