"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NumberField } from "@/components/ui/field";
import { EmptyState, Loading } from "@/components/ui/states";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { TEMPLATES } from "@/data/sessions";
import { buildSession, inPhase, nextTarget, sessionMinutes } from "@/domain/training";
import { RestTimer } from "@/components/studio/rest-timer";
import { Studio } from "@/components/studio/studio";
import { EXERCISE_DETAILS } from "@/data/exercise-details";
import { finishSession, saveSet } from "@/store/actions";
import { usePlan } from "@/store/use-plan";

export function SessionLog({ id }: { id: string }) {
  const view = usePlan();
  if (!view) return <Loading label="Loading the session" lines={8} />;
  return <Log key={view.today} id={id} view={view} />;
}

function Log({ id, view }: { id: string; view: NonNullable<ReturnType<typeof usePlan>> }) {
  const { plan, profile, state, today } = view;
  const session = buildSession(id, profile.equipment.value, plan.phase);
  const log = state.sessions.find((s) => s.date === today && s.sessionId === id);
  const [effort, setEffort] = useState(log?.effort);
  const [minutes, setMinutes] = useState(log?.minutes);
  const [notes, setNotes] = useState(log?.notes ?? ""), [rest, setRest] = useState<{ until: number; label: string } | null>(null), [shown, setShown] = useState<string | null>(null);
  const earlier = state.sessions.filter((s) => s.date < today).sort((a, b) => b.date.localeCompare(a.date));
  const done = state.days[today]?.done.includes("train") ?? false;
  const badEffort = effort !== undefined && (effort < 1 || effort > 10);

  return (
    <>
      <p className="mb-8 max-w-[42rem] text-ink-soft">
        About {sessionMinutes(session)} minutes. Warm up with five easy minutes and one or two light sets of the first big exercise. Stop each set with about {plan.phase.rir} repetitions in reserve.
      </p>
      <ol className="border-t border-line">
        {session.exercises.map((item) => {
          const e = inPhase(EXERCISE_BY_SLUG[item.slug], plan.phase);
          const sets = log?.sets[item.slug] ?? [];
          const advice = nextTarget(e, earlier.find((s) => s.sets[item.slug]?.length)?.sets[item.slug], plan.phase.rir);
          return (
            <li key={item.slug} className="border-b border-line py-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 className="type-subheading"><Link className="link" href={`/training/exercises/${e.slug}`}>{e.name}</Link></h2>
                <p className="type-data text-ink-soft">{item.sets} sets of {e.reps.join(" to ")}{e.unit === "reps" ? "" : ` ${e.unit}`}{e.perSide ? " each side" : ""}, rest {e.restSeconds} s</p>
              </div>
              <p className="mt-1 max-w-[42rem] text-sm">{advice.text}</p>
              <button type="button" className="link min-h-10 text-sm" aria-expanded={shown === e.slug} onClick={() => setShown(shown === e.slug ? null : e.slug)}>{shown === e.slug ? "Hide the movement" : "Show the movement"}</button>
              {shown === e.slug && <div className="max-w-xl"><Studio exercise={e} steps={EXERCISE_DETAILS[e.slug].steps} compact /></div>}
              <ol className="mt-4 space-y-3">
                {Array.from({ length: Math.max(item.sets, sets.length) }, (_, i) => (
                  <SetRow key={i} label={`${e.name}, set ${i + 1}`} n={i + 1} unit={e.unit === "reps" ? "reps" : e.unit === "seconds" ? "s" : "m"} value={sets[i]} disabled={i > sets.length} rir={plan.phase.rir} onSave={(s) => { saveSet(today, id, item.slug, i, s); if (s && !sets[i]) setRest({ until: Date.now() + e.restSeconds * 1000, label: `Rest, ${e.name.toLowerCase()}` }); }} />
                ))}
              </ol>
            </li>
          );
        })}
      </ol>
      <section className="mt-10 max-w-xl">
        <h2 className="type-heading">Finish</h2>
        <p className="mt-1 mb-5 text-ink-soft">Rate how hard the whole session felt. Effort times minutes gives the load shown on the Recovery page.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField id="effort" label="Effort" hint="1 is resting, 10 is everything you had." min={1} max={10} value={effort} onValue={setEffort} error={badEffort ? "Enter a number from 1 to 10." : null} />
          <NumberField id="minutes" label="Time taken" hint="From the warm-up on." unit="min" min={1} max={240} value={minutes} onValue={setMinutes} />
        </div>
        <label className="mt-5 block font-medium">Notes<textarea className="mt-1.5 min-h-24 w-full rounded-md border border-control bg-paper px-3 py-2 font-normal" maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <Button className="mt-5" disabled={badEffort} onClick={() => { finishSession(today, id, effort, minutes, notes); setRest(null); }}>{done ? "Update session" : "Finish session"}</Button>
        {done && <p role="status" className="mt-3 text-sm">Session finished and ticked off on Today.</p>}
      </section>
      {rest && <RestTimer key={rest.until} until={rest.until} label={rest.label} onChange={(until) => setRest(until ? { ...rest, until } : null)} />}
      {earlier.length === 0 && <div className="mt-10"><EmptyState title="No earlier sessions yet">Once you log one, each exercise shows what to lift next time.</EmptyState></div>}
    </>
  );
}

function SetRow({ label, n, unit, value, rir, disabled, onSave }: { label: string; n: number; unit: string; value?: { kg: number; reps: number; rir: number }; rir: number; disabled: boolean; onSave: (s: { kg: number; reps: number; rir: number } | null) => void }) {
  const [kg, setKg] = useState(value ? String(value.kg) : "");
  const [reps, setReps] = useState(value ? String(value.reps) : "");
  const [left, setLeft] = useState(value ? String(value.rir) : String(rir));
  const input = "nums min-h-11 w-full rounded-md border border-control bg-paper px-2.5 disabled:opacity-50";
  const ok = Number(reps) > 0 && Number(kg || 0) >= 0 && Number(left) >= 0;
  return (
    <li className="grid max-w-xl grid-cols-[1.25rem_1fr_1fr_1fr_4.5rem] items-end gap-2">
      <span className="nums pb-2.5 text-sm text-ink-soft">{n}</span>
      {([["kg", kg, setKg], [unit, reps, setReps], ["in reserve", left, setLeft]] as const).map(([name, v, set]) => (
        <label key={name} className="text-xs text-ink-soft">{name}
          <input className={input} type="number" inputMode="decimal" min={0} step="any" value={v} disabled={disabled} aria-label={`${label}: ${name}`} onChange={(e) => set(e.target.value)} />
        </label>
      ))}
      <button type="button" disabled={disabled || (!value && !ok)} aria-label={`${value ? "Update" : "Save"} ${label}`} onClick={() => onSave(ok ? { kg: Number(kg || 0), reps: Number(reps), rir: Number(left) } : null)} className="min-h-11 rounded-md border border-control bg-paper text-sm font-medium hover:border-forest disabled:opacity-45">
        {value ? "Saved" : "Save"}
      </button>
    </li>
  );
}

export const SESSION_IDS = Object.keys(TEMPLATES);
