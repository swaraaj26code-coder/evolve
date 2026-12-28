import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

const CONTROL =
  "w-full min-h-11 rounded-md border bg-paper px-3 text-base text-ink placeholder:text-ink-faint aria-invalid:border-terracotta";

interface FrameProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children: ReactNode;
}

function Frame({ id, label, hint, error, className, children }: FrameProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-0.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      <div className="mt-1.5">{children}</div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id: string, hint: ReactNode, error?: string | null) {
  return cx(hint ? `${id}-hint` : null, error ? `${id}-error` : null) || undefined;
}

type Common = { id: string; label: string; hint?: ReactNode; error?: string | null; wrapperClass?: string };

export function NumberField({
  id,
  label,
  hint,
  error,
  wrapperClass,
  unit,
  value,
  onValue,
  className,
  ...rest
}: Common &
  Omit<ComponentProps<"input">, "value" | "onChange" | "id"> & {
    unit?: string;
    value: number | undefined;
    onValue: (value: number | undefined) => void;
  }) {
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={wrapperClass}>
      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={value ?? ""}
          onChange={(e) => {
            const next = e.target.value.trim();
            const parsed = Number(next);
            onValue(next === "" || Number.isNaN(parsed) ? undefined : parsed);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cx(CONTROL, "nums border-control", unit && "pr-14", className)}
          {...rest}
        />
        {unit && (
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-ink-faint" aria-hidden="true">
            {unit}
          </span>
        )}
      </div>
    </Frame>
  );
}

export function TimeField({ id, label, hint, error, wrapperClass, value, onValue }: Common & { value: string | undefined; onValue: (value: string | undefined) => void }) {
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={wrapperClass}>
      <input
        id={id}
        type="time"
        value={value ?? ""}
        onChange={(e) => onValue(e.target.value || undefined)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cx(CONTROL, "nums border-control")}
      />
    </Frame>
  );
}

export function SelectField({ id, label, hint, error, wrapperClass, children, ...rest }: Common & ComponentProps<"select">) {
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={wrapperClass}>
      <select id={id} aria-describedby={describedBy(id, hint, error)} className={cx(CONTROL, "border-control")} {...rest}>
        {children}
      </select>
    </Frame>
  );
}

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

/** Radio buttons drawn as full-width options. Works with arrow keys like any radio group. */
export function ChoiceField<T extends string>({
  name,
  legend,
  hint,
  error,
  options,
  value,
  onValue,
  columns = 1,
}: {
  name: string;
  legend: string;
  hint?: ReactNode;
  error?: string | null;
  options: Choice<T>[];
  value: T | undefined;
  onValue: (value: T) => void;
  columns?: 1 | 2 | 3;
}) {
  return (
    <fieldset aria-describedby={describedBy(name, hint, error)}>
      <legend className="font-medium">{legend}</legend>
      {hint && (
        <p id={`${name}-hint`} className="mt-0.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      <div className={cx("mt-2 grid gap-2", columns === 2 && "sm:grid-cols-2", columns === 3 && "sm:grid-cols-3")}>
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-control bg-paper px-3.5 py-2.5 has-checked:border-forest has-checked:bg-mint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onValue(option.value)}
              className="mt-1.5 size-4 shrink-0 accent-forest outline-none"
            />
            <span>
              {option.label}
              {option.hint && <span className="block text-sm text-ink-soft">{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm font-medium text-terracotta">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function CheckField({ id, label, hint, checked, onChecked }: { id: string; label: string; hint?: string; checked: boolean; onChecked: (checked: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChecked(e.target.checked)} className="mt-1 size-[1.125rem] shrink-0 accent-forest" />
      <span>
        {label}
        {hint && <span className="block text-sm text-ink-soft">{hint}</span>}
      </span>
    </label>
  );
}
