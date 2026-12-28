import type { ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import type { Status } from "@/models/status";
import { Cite } from "./cite";
import { StatusMark } from "./status-mark";

interface NoteProps {
  status?: Status;
  statusText?: string;
  refs?: string[];
  children: ReactNode;
  className?: string;
}

/** A margin note: what a statement rests on, set beside it rather than in a footer. */
export function Note({ status, statusText, refs = [], children, className }: NoteProps) {
  return (
    <aside className={cx("border-l-2 border-sage-soft pl-4 text-sm text-ink-soft", className)}>
      {status && <StatusMark status={status} label={statusText} text className="mb-1 font-medium text-ink" />}
      <div className="space-y-1.5">{children}</div>
      {refs.length > 0 && (
        <p className="mt-1.5">
          <span className="sr-only">Sources: </span>
          <Cite refs={refs} />
        </p>
      )}
    </aside>
  );
}
