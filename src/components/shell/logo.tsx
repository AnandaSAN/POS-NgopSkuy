/** Cangkir enamel: badan hijau dengan garis bibir. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <path
        d="M22 12h2.5a4.5 4.5 0 0 1 0 9H21"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        d="M4 11h19v9a7 7 0 0 1-7 7h-5a7 7 0 0 1-7-7z"
        fill="currentColor"
      />
      <rect x="3" y="6" width="21" height="3" rx="1.5" fill="currentColor" />
    </svg>
  );
}
