"use client";

import { cx } from "./cx";

/** Five buttons from low to high. Pressing the chosen one again clears it. */
export function ScaleInput({ label, low, high, value, onValue, name }: { label: string; low: string; high: string; value: number | undefined; onValue: (value: number | undefined) => void; name: string }) {
  return (
    <div role="group" aria-labelledby={`${name}-label`}>
      <p id={`${name}-label`} className="font-medium">
        {label}
      </p>
      <div className="mt-1.5 grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={value === n}
            aria-label={`${n} of 5${n === 1 ? `, ${low}` : n === 5 ? `, ${high}` : ""}`}
            onClick={() => onValue(value === n ? undefined : n)}
            className={cx(
              "nums min-h-11 rounded-md border text-base transition-colors",
              value === n ? "border-forest bg-forest font-semibold text-ivory" : "border-control bg-paper hover:border-forest",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-xs text-ink-faint" aria-hidden="true">
        <span>{low}</span>
        <span>{high}</span>
      </p>
    </div>
  );
}
