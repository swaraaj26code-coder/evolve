import type { ReactNode } from "react";
import { EVIDENCE_LABEL, EVIDENCE_STATUS } from "@/models/status";
import { CLAIM_BY_ID } from "@/research";
import { Cite } from "./cite";
import { StatusMark } from "./status-mark";

/** Advice first; the finding, the counter-argument and the sources sit beside it. */
export function Claims({ ids }: { ids: string[] }): ReactNode {
  const claims = ids.map((id) => CLAIM_BY_ID[id]).filter(Boolean);
  return (
    <ul>
      {claims.map((c) => (
        <li key={c.id} id={c.id} className="grid gap-x-10 gap-y-3 border-t border-line py-6 first:border-0 first:pt-0 xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="max-w-[42rem]">
            <p className="text-lg">{c.practice}</p>
            <p className="mt-2 text-ink-soft">{c.claim}</p>
          </div>
          <div className="border-l-2 border-sage-soft pl-4 text-sm text-ink-soft">
            <StatusMark status={EVIDENCE_STATUS[c.status]} label={EVIDENCE_LABEL[c.status]} text className="font-medium text-ink" />
            {c.counter && <p className="mt-1">On the other side: {c.counter}</p>}
            <p className="mt-1.5"><span className="sr-only">Sources: </span><Cite refs={c.refs} /></p>
          </div>
        </li>
      ))}
    </ul>
  );
}
