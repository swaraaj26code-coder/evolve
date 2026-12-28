"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import type { DayEvent } from "@/domain/schedule";
import { toClock } from "@/domain/time";
import { toggleDone } from "@/store/actions";

export function DayList({ events, done, date, now, hideCalories }: { events: DayEvent[]; done: string[]; date: string; now: number; hideCalories: boolean }) {
  const next = events.find((e) => e.start + (e.minutes ?? 0) >= now && !done.includes(e.id));

  return (
    <ol className="border-t border-line">
      {events.map((event) => {
        const checked = done.includes(event.id);
        const isNext = event === next;
        const box = `task-${event.id}`;
        return (
          <li key={event.id} className={cx("grid grid-cols-[3.25rem_1.75rem_minmax(0,1fr)] items-start gap-x-2 border-b border-line py-3.5 sm:grid-cols-[4rem_2rem_minmax(0,1fr)_auto]", isNext && "bg-mint/60")}>
            <time className={cx("type-data pt-px pl-1", isNext ? "font-semibold text-forest" : "text-ink-soft")} dateTime={toClock(event.start)}>
              {toClock(event.start)}
            </time>
            {event.task ? (
              <input
                id={box}
                type="checkbox"
                checked={checked}
                onChange={() => toggleDone(date, event.id)}
                aria-label={`Mark done: ${event.title}`}
                className="mt-[0.2rem] size-5 accent-forest"
              />
            ) : (
              <span className="mt-[0.55rem] ml-[0.35rem] size-2 rounded-full border border-control" aria-hidden="true" />
            )}
            <div className={cx(checked && "text-ink-soft")}>
              <p className="font-medium">
                {isNext && <span className="sr-only">Next: </span>}
                {event.href ? (
                  <Link href={event.href} className="link">
                    {event.title}
                  </Link>
                ) : (
                  event.title
                )}
              </p>
              {event.detail && <p className="text-sm text-ink-soft">{event.detail}</p>}
            </div>
            {event.proteinG !== undefined && (
              <p className="type-data col-start-3 text-sm text-ink-soft sm:col-start-4 sm:pr-1 sm:text-right">
                <span className="text-ink">{event.proteinG} g</span> protein
                {!hideCalories && <span className="sm:block"> {event.kcal} kcal</span>}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
