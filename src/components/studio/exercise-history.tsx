"use client";

import Link from "next/link";
import { EmptyState, Loading } from "@/components/ui/states";
import { TrendChart } from "@/components/ui/trend-chart";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { TEMPLATES } from "@/data/sessions";
import { exerciseHistory } from "@/domain/progress";
import { shortDate } from "@/domain/time";
import { inPhase, nextTarget } from "@/domain/training";
import { usePlan } from "@/store/use-plan";

/** What was logged for this exercise, and what to do next. */
export function ExerciseHistory({ slug }: { slug: string }) {
  const view = usePlan();
  if (!view) return <Loading />;
  const { state, plan, profile } = view, exercise = inPhase(EXERCISE_BY_SLUG[slug], plan.phase), history = exerciseHistory(state.sessions, slug);
  const planned = plan.week.find((d) => d.session?.exercises.some((e) => e.slug === slug))?.session;
  const session = planned ?? Object.values(TEMPLATES).find((t) => t.slots.some((s) => s[profile.equipment.value] === slug));
  const start = session && <p className="mt-4"><Link className="link font-medium" href={`/training/session/${session.id}`}>Log it in {session.name}</Link></p>;
  if (history.length === 0) return <><EmptyState title="Nothing logged yet">{nextTarget(exercise, undefined, plan.phase.rir).text}</EmptyState>{start}</>;
  const loaded = history.some((h) => h.topKg > 0), unit = exercise.unit === "reps" ? "reps" : exercise.unit === "seconds" ? "s" : "m", guess = history.some((h) => h.max !== null);
  return (
    <>
      <p className="mb-5 max-w-[42rem] text-lg">{nextTarget(exercise, history.at(-1)!.sets, plan.phase.rir).text}</p>
      {history.length > 1 ? (
        <TrendChart label={`Best set of ${exercise.name} on each day`} points={history.map((h) => ({ x: shortDate(h.date), top: loaded ? h.topKg : h.topReps, max: h.max }))}
          series={[{ key: "top", name: loaded ? "Heaviest set" : "Best set", unit: loaded ? "kg" : unit, color: "var(--color-forest)" }, ...(guess ? [{ key: "max", name: "Estimated one-repetition maximum", unit: "kg", color: "var(--color-terracotta)", dashed: true }] : [])]} />
      ) : <p className="text-ink-soft">One day logged. A second one starts the chart.</p>}
      {guess && <p className="mt-3 max-w-[42rem] text-sm text-ink-soft">The dashed line is a calculation (Epley: weight × (1 + repetitions ÷ 30)), from sets of 12 or fewer. It is not a measurement and not a weight to attempt.</p>}
      <table className="mt-5 w-full max-w-3xl text-left text-sm">
        <caption className="sr-only">Every set logged</caption>
        <thead className="text-ink-soft"><tr><th className="pb-2 font-normal">Date</th><th className="pb-2 font-normal">Sets (weight × {unit}, left in reserve)</th></tr></thead>
        <tbody>{[...history].reverse().slice(0, 8).map((h) => <tr key={h.date} className="border-t border-line"><th scope="row" className="nums w-20 py-2 font-normal text-ink-soft">{shortDate(h.date)}</th><td className="nums py-2">{h.sets.map((s) => `${s.kg > 0 ? `${s.kg} kg × ` : ""}${s.reps} (${s.rir})`).join(", ")}</td></tr>)}</tbody>
      </table>
      {start}
    </>
  );
}
