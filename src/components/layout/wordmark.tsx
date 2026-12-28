import Link from "next/link";

/** The mark is one day: the sun's path crossing the horizon, with a dot for where you are. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 24" className={className} aria-hidden="true">
      <path d="M1 14.500h30" stroke="var(--color-sage)" strokeWidth="1.500" />
      <path
        d="M1 20.500c4.500 0 5.500-2.700 7.600-7.200C10.600 8.900 12.300 3.500 16 3.500s5.400 5.400 7.400 9.800c2.100 4.500 3.100 7.200 7.600 7.200"
        fill="none"
        stroke="var(--color-forest)"
        strokeWidth="2.200"
        strokeLinecap="round"
      />
      <circle cx="10.300" cy="9.300" r="3.400" fill="var(--color-terracotta)" stroke="var(--color-ivory)" strokeWidth="1.600" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 rounded-sm text-ink" aria-label="Evolve, today">
      <Mark className="h-6 w-8" />
      <span className="text-[1.375rem] leading-none font-semibold [font-stretch:118%] tracking-[-0.015em]">Evolve</span>
    </Link>
  );
}
