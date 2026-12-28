"use client";

import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { EmptyState, Loading } from "@/components/ui/states";
import { PHASES } from "@/data/phases";
import { projectWeight } from "@/domain/simulate";
import { addDays, shortDate } from "@/domain/time";
import { setStartDate } from "@/store/actions";
import { usePlan } from "@/store/use-plan";

export function RoadmapView() {
  const view = usePlan();
  if (!view) return <Loading lines={10} />;
  const { plan, state, today, profile } = view;
  const first = PHASES.findIndex((p) => p.id === (profile.experience.value === "regular" ? "hypertrophy" : profile.experience.value === "some" ? "strength" : "foundation"));
  const offset = PHASES[first].fromWeek - 1;
  const phases = PHASES.slice(first);
  return (
    <>
      <div className="mb-10 flex flex-wrap items-center gap-x-8 gap-y-4">
        {state.startedOn ? <p className="text-lg">Week {view.weekNumber}, <strong className="font-semibold">{plan.phase.name}</strong> phase. Started {shortDate(state.startedOn)}.</p> : <><p className="max-w-[34rem] text-lg text-ink-soft">The weeks start counting when you say so.</p><Button onClick={() => setStartDate(today)}>Start today</Button></>}
        {state.startedOn && <Button look="quiet" onClick={() => setStartDate(null)}>Clear start date</Button>}
      </div>
      <ol className="relative ml-2 border-l-2 border-sage-soft">
        {phases.map((p) => {
          const now = !!state.startedOn && p.id === plan.phase.id;
          const from = p.fromWeek - offset, to = p.toWeek - offset;
          return (
            <li key={p.id} aria-current={now ? "step" : undefined} className="relative pb-11 pl-8 last:pb-0">
              <span className={cx("absolute top-1.5 -left-[0.5625rem] size-4 rounded-full border-2 border-ivory", now ? "bg-terracotta" : "bg-leaf")} aria-hidden="true" />
              <h3 className="type-heading">{p.name}{now && <span className="ml-3 text-base font-normal text-terracotta">You are here</span>}</h3>
              <p className="text-sm text-ink-soft">Weeks {from} to {to}{state.startedOn && `, from ${shortDate(addDays(state.startedOn, (from - 1) * 7))}`}</p>
              <p className="mt-2 max-w-[42rem]">{p.aim}</p>
              <p className="type-data mt-2 text-sm text-ink-soft">{p.setsMain} sets of main exercises, {p.setsSupport} of the others, {p.rir} in reserve. {p.aerobicMinutes} minutes of cardio and about {p.steps.toLocaleString("en-IN")} steps a day.</p>
              <p className="mt-3 text-sm font-medium">{p.id === "consolidation" ? "At the end" : "Move on when"}</p>
              <ul className="list-disc pl-5 text-sm">{p.move.map((m) => <li key={m}>{m}</li>)}</ul>
            </li>
          );
        })}
      </ol>
    </>
  );
}

export function Projection() {
  const view = usePlan();
  if (!view) return <Loading />;
  if (view.gentle) return <EmptyState title="Projection is off">You told us about an eating disorder, so weight projections stay hidden.</EmptyState>;
  const start = view.profile.weightKg.value;
  return (
    <>
      <table className="w-full max-w-2xl text-left">
        <thead><tr className="text-sm text-ink-soft"><th className="pb-2 font-normal">If</th><th className="pb-2 text-right font-normal">Weight after 12 weeks</th></tr></thead>
        <tbody>{projectWeight(view.plan, start, 12).map((p) => <tr key={p.label} className="border-t border-line"><th scope="row" className="py-3 font-normal">{p.label}</th><td className="type-data text-right">{p.end.toFixed(1)} kg <span className="text-ink-soft">({p.end - start >= 0.05 ? "+" : ""}{(p.end - start).toFixed(1)})</span></td></tr>)}</tbody>
      </table>
      <p className="mt-4 max-w-[42rem] text-ink-soft">A calculation, not a prediction. It assumes you eat the target every day. The spread is the reason to weigh in: two weeks of readings tell you which row you are in, long before week 12.</p>
    </>
  );
}
