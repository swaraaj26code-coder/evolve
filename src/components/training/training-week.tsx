"use client";

import Link from "next/link";
import { Loading } from "@/components/ui/states";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { MUSCLES } from "@/data/muscles";
import { SCREENING } from "@/data/screening";
import { sessionMinutes, weeklySets } from "@/domain/training";
import { WEEKDAYS } from "@/domain/time";
import { usePlan } from "@/store/use-plan";

export function TrainingWeek() {
  const view = usePlan();
  if (!view) return <Loading label="Loading your sessions" lines={6} />;
  const { plan, profile } = view;
  const wait = SCREENING.some((q) => q.waitForDoctor && profile.screening.value?.includes(q.id));
  return (
    <>
      {wait && <p role="alert" className="mb-6 rounded-lg bg-terracotta-soft px-5 py-4 font-medium">Your health check says to see a doctor first. Please leave these sessions until you have had a yes.</p>}
      <p className="mb-5 text-ink-soft">
        {plan.phase.name} phase: {plan.phase.setsMain} sets of main exercises, {plan.phase.setsSupport} of the others, stopping with about {plan.phase.rir} repetitions in reserve.
      </p>
      <ul className="grid gap-x-12 md:grid-cols-2">
        {plan.week.map((day, i) =>
          day.session ? (
            <li key={i} className="border-t border-line py-5">
              <h3 className="type-subheading">
                <Link className="link" href={`/training/session/${day.session.id}`}>{day.session.name}</Link>
              </h3>
              <p className="text-sm text-ink-soft">{WEEKDAYS[i]}, about {sessionMinutes(day.session)} minutes</p>
              <ul className="mt-3 space-y-1 text-sm">
                {day.session.exercises.map((e) => (
                  <li key={e.slug} className="flex justify-between gap-4">
                    <Link className="link" href={`/training/exercises/${e.slug}`}>{EXERCISE_BY_SLUG[e.slug].name}</Link>
                    <span className="type-data shrink-0 text-ink-soft">{e.sets} × {EXERCISE_BY_SLUG[e.slug].reps.join("–")}{EXERCISE_BY_SLUG[e.slug].unit === "seconds" ? " s" : EXERCISE_BY_SLUG[e.slug].unit === "metres" ? " m" : ""}</span>
                  </li>
                ))}
              </ul>
            </li>
          ) : null,
        )}
      </ul>
    </>
  );
}

export function VolumeChart() {
  const view = usePlan();
  if (!view) return <Loading lines={6} />;
  const totals = weeklySets(view.plan.week);
  const max = 20;
  return (
    <table className="w-full max-w-2xl">
      <caption className="sr-only">Weekly sets for each main muscle</caption>
      <thead className="sr-only"><tr><th>Muscle</th><th>Sets a week</th></tr></thead>
      <tbody>
        {MUSCLES.filter((m) => m.tracked).map((m) => {
          const n = totals[m.id] ?? 0;
          return (
            <tr key={m.id}>
              <th scope="row" className="w-44 py-1.5 pr-4 text-left text-sm font-normal">{m.name}</th>
              <td className="py-1.5">
                <div className="flex items-center gap-3">
                  <div className="h-2.5 rounded-r-[4px] bg-leaf" style={{ width: `${(Math.min(n, max) / max) * 85}%` }} />
                  <span className="type-data text-sm">{n}</span>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
