import type { ReactNode } from "react";
import { cx } from "./cx";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("skeleton", className)} aria-hidden="true" />;
}

/** A block of grey lines with one spoken message, used while saved answers are read. */
export function Loading({ label = "Loading your plan", lines = 4 }: { label?: string; lines?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cx("h-5", i === lines - 1 ? "w-2/5" : i % 2 ? "w-4/5" : "w-full")} />
      ))}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-5 py-6">
      <p className="type-subheading">{title}</p>
      <div className="mt-1.5 max-w-[38rem] text-ink-soft">{children}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** For something the person should act on. Terracotta is used for nothing else but "now". */
export function Alert({ title, children, tone = "attention" }: { title: string; children: ReactNode; tone?: "attention" | "plain" }) {
  return (
    <div
      role={tone === "attention" ? "alert" : undefined}
      className={cx(
        "rounded-lg px-5 py-4",
        tone === "attention" ? "bg-terracotta-soft" : "bg-mint",
      )}
    >
      <p className="font-semibold">{title}</p>
      <div className="mt-1 max-w-[42rem]">{children}</div>
    </div>
  );
}
