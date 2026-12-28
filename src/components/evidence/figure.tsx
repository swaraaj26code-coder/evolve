import type { ReactNode } from "react";
import type { Status } from "@/models/status";
import { StatusMark } from "./status-mark";

/** A number with its certainty attached, the way a footnote mark is attached to a word. */
export function Figure({ status, label, children }: { status: Status; label: string; children: ReactNode }) {
  return (
    <span className="whitespace-nowrap">
      {children}
      <span className="ml-[0.12em] inline-block align-super text-[0.44em] leading-none">
        <StatusMark status={status} label={label} />
      </span>
    </span>
  );
}
