"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { EmptyState, Loading } from "@/components/ui/states";
import { TrendChart } from "@/components/ui/trend-chart";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { PHASES } from "@/data/phases";
import { checkpoints, newBests, worked } from "@/domain/progress";
import { addDays, shortDate } from "@/domain/time";
import { usePlan, type PlanView } from "@/store/use-plan";

const MARKS = [1, 10, 25, 50, 100, 150, 200];

/** Dated facts from the log. Nothing here is a forecast. */
function milestones({ state, today }: PlanView): { date: string; text: string; href?: string }[] {
  const done = state.sessions.filter(worked).sort((a, b) => a.date.localeCompare(b.date));
  return [
    ...MARKS.filter((n) => done[n - 1]).map((n) => ({ date: done[n - 1].date, text: n === 1 ? "First session recorded" : `${n} sessions recorded` })),
    ...newBests(state.sessions, today, 365).map((b) => {
      const { name, unit } = EXERCISE_BY_SLUG[b.slug];
      return { date: b.date, text: `${name}: ${b.kg} kg for ${b.reps} ${unit}, up from ${b.previous} kg`, href: `/training/exercises/${b.slug}` };
    }),
  ].sort((a, b) => b.date.localeCompare(a.date));
}

export function JourneyRecord() {
  const view = usePlan();
  if (!view) return <Loading lines={8} />;
  const { state, today, profile } = view, rows = checkpoints(state, today), target = profile.daysPerWeek.value;
  if (rows.length === 0) return <EmptyState title="No weeks to show yet">Set a start date above. Each week then adds a checkpoint made only from what you record.</EmptyState>;

  const experience = profile.experience.value, first = PHASES.findIndex((p) => p.id === (experience === "regular" ? "hypertrophy" : experience === "some" ? "strength" : "foundation"));
  const phases = PHASES.slice(first), offset = phases[0].fromWeek - 1, now = rows.length, full = rows.slice(0, -1), met = full.filter((r) => r.sessions >= target).length;
  const recent = rows.slice(-16), slept = recent.filter((r) => r.sleep !== null).length, marks = milestones(view);

  return (
    <div className="space-y-12">
      <div>
        <p className="max-w-[42rem] text-lg">
          {full.length === 0 ? `Week 1: ${rows[0].sessions} of ${target} sessions so far.` : `You trained on ${target} days or more in ${met} of ${full.length} finished week${full.length === 1 ? "" : "s"}. This week: ${rows.at(-1)!.sessions} of ${target}.`}
        </p>
        <ol className="mt-6 space-y-3" aria-label="Weekly checkpoints by phase">
          {phases.map((p) => (
            <li key={p.id} className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[8rem_1fr]">
              <span className="text-sm font-medium">{p.name}</span>
              <ol className="flex flex-wrap gap-1">
                {Array.from({ length: p.toWeek - p.fromWeek + 1 }, (_, i) => {
                  const week = p.fromWeek - offset + i, row = rows[week - 1], count = row?.sessions ?? 0;
                  const words = row ? `Week ${week}, from ${shortDate(row.start)}: ${count} of ${target} sessions` : `Week ${week}, from ${shortDate(addDays(rows[0].start, (week - 1) * 7))}: ahead`;
                  return (
                    <li key={week} title={words} className={cx("nums grid h-7 w-7 place-items-center rounded-sm text-xs", !row ? "bg-shade text-ink-soft" : count >= target ? "bg-forest text-ivory" : count > 0 ? "bg-sage-soft text-ink" : "border border-dashed border-control text-ink-soft", week === now && "outline-2 outline-offset-1 outline-terracotta")}>
                      <span aria-hidden="true">{week}</span><span className="sr-only">{words}</span>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
          {[["bg-forest", "All planned sessions"], ["bg-sage-soft", "Some"], ["border border-dashed border-control", "None recorded"], ["bg-shade", "Ahead"]].map(([look, text]) => <span key={text} className="flex items-center gap-1.5"><span className={cx("size-3.5 rounded-[3px]", look)} aria-hidden="true" />{text}</span>)}
        </p>
      </div>

      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <section>
          <h3 className="type-subheading mb-3">Sets each week</h3>
          {recent.some((r) => r.sets > 0) ? <TrendChart label="Sets recorded each programme week" axis="Week" from={0} points={recent.map((r) => ({ x: `${r.week}`, sets: r.sets }))} series={[{ key: "sets", name: "Sets recorded", color: "var(--color-leaf)", kind: "bar" }]} /> : <p className="text-ink-soft">No sets recorded yet.</p>}
        </section>
        <section>
          <h3 className="type-subheading mb-3">Average sleep</h3>
          {slept > 1 ? <TrendChart label="Average hours of sleep each programme week" axis="Week" points={recent.map((r) => ({ x: `${r.week}`, sleep: r.sleep }))} series={[{ key: "sleep", name: "Hours a night", unit: "h", color: "var(--color-terracotta)" }]} /> : <p className="text-ink-soft">Two weeks with a morning check-in start this chart. <Link className="link" href="/recovery">Recovery</Link></p>}
        </section>
      </div>

      <section>
        <h3 className="type-subheading">Milestones</h3>
        {marks.length === 0 ? <p className="mt-2 text-ink-soft">Your first finished session appears here.</p> : (
          <ul className="mt-3 max-w-3xl border-t border-line">{marks.slice(0, 12).map((m) => <li key={m.date + m.text} className="grid grid-cols-[5rem_1fr] border-b border-line py-2.5"><span className="nums text-sm text-ink-soft">{shortDate(m.date)}</span>{m.href ? <Link className="link" href={m.href}>{m.text}</Link> : <span>{m.text}</span>}</li>)}</ul>
        )}
        <p className="mt-3 max-w-[42rem] text-sm text-ink-soft">A heavier set shows strength on that day. It does not measure muscle growth. For size, use <Link className="link" href="/health#measurements">tape measurements</Link>.</p>
      </section>
    </div>
  );
}
