import { cx } from "@/components/ui/cx";
import { STATUS_LABEL, type Status } from "@/models/status";

const TONE: Record<Status, string> = {
  verified: "text-forest",
  estimated: "text-leaf",
  uncertain: "text-terracotta",
  missing: "text-ink-faint",
};

/** Four shapes, so the meaning never depends on colour. */
function Glyph({ status }: { status: Status }) {
  switch (status) {
    case "verified":
      return (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" />
          <path d="M4.9 8.3 7.1 10.4 11.2 5.9" fill="none" stroke="var(--color-paper)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "estimated":
      return (
        <>
          <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M8 1.8a6.2 6.2 0 0 0 0 12.4Z" fill="currentColor" />
        </>
      );
    case "uncertain":
      return (
        <>
          <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M4.6 8.7c1-1.7 2.1-1.7 3.4-.6s2.400 1.100 3.400-.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case "missing":
      return <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.600 2.270" />;
  }
}

interface Props {
  status: Status;
  /** Read out instead of the plain status name, and shown on hover. */
  label?: string;
  /** Show the words beside the mark. */
  text?: boolean;
  className?: string;
}

export function StatusMark({ status, label, text = false, className }: Props) {
  const words = label ?? STATUS_LABEL[status];
  return (
    <span className={cx("inline-flex items-baseline gap-1.5", className)} title={text ? undefined : words}>
      <svg viewBox="0 0 16 16" className={cx("size-[0.82em] shrink-0 translate-y-[0.08em]", TONE[status])} aria-hidden="true">
        <Glyph status={status} />
      </svg>
      <span className={text ? undefined : "sr-only"}>{words}</span>
    </span>
  );
}
