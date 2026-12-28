"use client";

import { cx } from "./cx";

/** A small set of views to switch between. Buttons with aria-pressed, reachable by keyboard. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onValue,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onValue: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-md sm:gap-1 bg-shade p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onValue(option.value)}
          className={cx(
            "min-h-10 rounded-sm px-2.5 text-sm font-medium sm:px-3.5 transition-colors",
            option.value === value ? "bg-paper text-ink shadow-[0_0_0_1px_var(--color-line-strong)]" : "text-ink-soft hover:text-ink",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
