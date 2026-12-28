"use client";

import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { StatusMark } from "@/components/evidence/status-mark";
import { missingItems } from "@/domain/resolve";
import type { EvolveState } from "@/models/log";

/** What the plan does not know yet, and what each answer would change. */
export function Unknowns({ state, limit = 4 }: { state: EvolveState; limit?: number }) {
  const items = missingItems(state.answers, state.bloodPressure.length > 0);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="unknowns-title">
      <h2 id="unknowns-title" className="type-heading">
        Still missing: {items.length}
      </h2>
      <ul className="mt-3 border-t border-line">
        {items.slice(0, limit).map((item) => (
          <li key={item.key} className="border-b border-line py-3">
            <Link href={item.key === "bloodPressure" ? "/health#blood-pressure" : `/start?step=${item.step}`} className="link font-medium">
              <StatusMark status="missing" className="mr-1.5" />
              {item.label}
            </Link>
            <p className="text-sm text-ink-soft">{item.changes}</p>
          </li>
        ))}
      </ul>
      <ButtonLink href="/start" look="secondary" size="sm" className="mt-4">
        {state.baselineDone ? "Fill in the rest" : "Complete the baseline"}
      </ButtonLink>
    </section>
  );
}
