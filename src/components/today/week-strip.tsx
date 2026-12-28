"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { SLOTS } from "@/domain/food";
import type { Plan } from "@/domain/plan";
import { fromIso, WEEKDAYS, weekOf } from "@/domain/time";
import type { DayLog } from "@/models/log";

function Dot({ state }: { state: "done" | "planned" | "missed" | "rest" }) {
  const words = { done: "Done", planned: "Planned", missed: "Not ticked", rest: "Rest" }[state];
  return (
    <>
      <svg viewBox="0 0 16 16" className="mx-auto size-4" aria-hidden="true">
        {state === "done" && (
          <>
            <circle cx="8" cy="8" r="7" fill="var(--color-forest)" />
            <path d="M4.9 8.300 7.100 10.400 11.200 5.900" fill="none" stroke="var(--color-paper)" strokeWidth="1.700" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {state === "planned" && <circle cx="8" cy="8" r="6" fill="none" stroke="var(--color-forest)" strokeWidth="1.600" />}
        {state === "missed" && <circle cx="8" cy="8" r="6" fill="none" stroke="var(--color-control)" strokeWidth="1.600" strokeDasharray="2.600 2.300" />}
        {state === "rest" && <path d="M5 8h6" stroke="var(--color-control)" strokeWidth="1.600" strokeLinecap="round" />}
      </svg>
      <span className="sr-only">{words}</span>
    </>
  );
}

export function WeekStrip({ plan, days, today, startedOn }: { plan: Plan; days: Record<string, DayLog>; today: string; startedOn: string | null }) {
  const dates = weekOf(today);
  const row = "border-t border-line";
  const head = "py-2.5 pr-2 text-left text-sm font-medium";

  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="This week at a glance">
      <table className="w-full min-w-[19rem] table-fixed text-center">
        <caption className="sr-only">Training, protein and sleep for each day of this week</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[25%]">
              <span className="sr-only">Measure</span>
            </th>
            {dates.map((date, i) => (
              <th key={date} scope="col" className={cx("pb-2 text-sm font-normal", date === today ? "font-semibold text-forest" : "text-ink-soft")}>
                <abbr title={WEEKDAYS[i]} className="no-underline">
                  {WEEKDAYS[i].slice(0, 3)}
                </abbr>
                <span className="nums block">{fromIso(date).getDate()}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className={row}>
            <th scope="row" className={head}>
              Training
            </th>
            {dates.map((date, i) => {
              const day = plan.week[i];
              const done = days[date]?.done.includes("train");
              const state = done ? "done" : day.kind === "easy" ? "rest" : date < today && startedOn && date >= startedOn ? "missed" : "planned";
              return (
                <td key={date}>
                  <Dot state={state} />
                </td>
              );
            })}
          </tr>
          <tr className={row}>
            <th scope="row" className={head}>
              Protein ticked
            </th>
            {dates.map((date, i) => {
              const done = days[date]?.done ?? [];
              const grams = plan.menu[i].meals.filter((_, m) => done.includes(SLOTS[m])).reduce((sum, meal) => sum + meal.nutrition.protein, 0);
              return (
                <td key={date} className="type-data text-xs sm:text-sm">
                  {grams > 0 ? `${Math.round(grams)} g` : <span className="text-ink-faint">{date > today ? "" : "0 g"}</span>}
                </td>
              );
            })}
          </tr>
          <tr className={row}>
            <th scope="row" className={head}>
              Sleep
            </th>
            {dates.map((date) => {
              const hours = days[date]?.sleepHours;
              return (
                <td key={date} className="type-data text-xs sm:text-sm">
                  {hours !== undefined ? `${hours} h` : <span className="text-ink-faint">{date > today ? "" : <span title="Not entered">–</span>}</span>}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
      <p className="mt-3 text-sm text-ink-soft">
        <Link href="/week" className="link">
          See the whole week
        </Link>
      </p>
    </div>
  );
}
