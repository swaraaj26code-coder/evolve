"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { StatusMark } from "@/components/evidence/status-mark";
import { Button, ButtonLink } from "@/components/ui/button";
import { CheckField } from "@/components/ui/field";
import { Alert, Loading } from "@/components/ui/states";
import { CITY_BY_ID } from "@/data/cities";
import { isoDate } from "@/domain/time";
import type { Origin, Resolved } from "@/models/profile";
import type { Status } from "@/models/status";
import { loadExample, replaceState, resetState, setHideCalories } from "@/store/actions";
import { parseState } from "@/store/storage";
import { usePlan } from "@/store/use-plan";

const ORIGIN: Record<Origin, [Status, string]> = { given: ["verified", "You told us"], assumed: ["uncertain", "Assumed"], missing: ["missing", "Missing"] };
const GOAL = { balanced: "Stronger at about the same weight", gain: "Gain muscle and some weight", lose: "Lose fat, keep muscle" };
const EXPERIENCE = { none: "New or returning", some: "Now and then", regular: "Twice a week or more, for 6 months" };
const EQUIPMENT = { gym: "A gym", dumbbells: "Dumbbells", bodyweight: "Body weight" };

export function ProfileView() {
  const view = usePlan();
  if (!view) return <Loading lines={12} />;
  const p = view.profile;
  const yes = (r: Resolved<boolean>) => (r.value ? "Yes" : "No");
  const groups: [string, string, [string, Resolved<unknown>, string][]][] = [
    ["Body and goal", "body", [["Age", p.age, `${p.age.value}`], ["Sex", p.sex, p.sex.value ?? "Not given"], ["Height", p.heightCm, `${p.heightCm.value} cm`], ...(view.gentle ? [] : ([["Weight", p.weightKg, `${p.weightKg.value} kg`], ["Waist", p.waistCm, p.waistCm.value ? `${p.waistCm.value} cm` : "Not measured"]] as [string, Resolved<unknown>, string][])), ["Goal", p.goal, GOAL[p.goal.value]]]],
    ["Food", "food", [["Eggs", p.eggs, yes(p.eggs)], ["Milk, curd, paneer", p.dairy, yes(p.dairy)], ["Soy", p.soy, yes(p.soy)], ["Whey", p.whey, yes(p.whey)], ["Allergies", p.allergies, p.allergies.value.join(", ") || "None"], ["Acid reflux", p.reflux, yes(p.reflux)], ["Budget", p.budgetPerDay, p.budgetPerDay.value ? `₹${p.budgetPerDay.value} a day` : "Not given"]]],
    ["Your day", "day", [["City", p.city, CITY_BY_ID[p.city.value].name], ["Get up", p.wake, p.wake.value], ["Work", p.workStart, `${p.workStart.value} to ${p.workEnd.value}`], ["Travel", p.commuteMinutes, `${p.commuteMinutes.value} minutes each way`], ["Train at", p.trainAt, p.trainAt.value], ["Sleep", p.sleepHours, `${p.sleepHours.value} hours`], ["Steps", p.steps, `${p.steps.value.toLocaleString("en-IN")} a day`]]],
    ["Training", "training", [["Experience", p.experience, EXPERIENCE[p.experience.value]], ["Equipment", p.equipment, EQUIPMENT[p.equipment.value]], ["Strength days", p.daysPerWeek, `${p.daysPerWeek.value} a week`]]],
    ["Health check", "health", [["Screening", p.screening, p.screening.value === null ? "Not answered" : p.screening.value.length ? `${p.screening.value.length} answered yes` : "All answered no"]]],
  ];
  return (
    <div className="grid gap-x-14 gap-y-10 md:grid-cols-2">
      {groups.map(([title, step, rows]) => (
        <section key={step} className="@container">
          <div className="flex items-baseline justify-between"><h2 className="type-heading">{title}</h2><Link className="link text-sm" href={`/start?step=${step}`}>Edit<span className="sr-only"> {title.toLowerCase()}</span></Link></div>
          <dl className="mt-3 border-t border-line">
            {rows.map(([k, r, text]) => <div key={k} className="grid grid-cols-[8rem_minmax(0,1fr)] items-baseline gap-x-3 gap-y-0.5 border-b border-line py-2.5 @md:grid-cols-[8.5rem_minmax(0,1fr)_auto]"><dt className="text-ink-soft">{k}</dt><dd className="first-letter:uppercase">{text}</dd><dd className="col-start-2 text-sm text-ink-soft @md:col-start-auto"><StatusMark status={ORIGIN[r.origin][0]} label={ORIGIN[r.origin][1]} text /></dd></div>)}
          </dl>
        </section>
      ))}
    </div>
  );
}

export function DataControls() {
  const view = usePlan();
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [asking, setAsking] = useState(false);
  if (!view) return <Loading />;
  const { state, today } = view;
  const empty = Object.keys(state.days).length === 0 && [state.bloodPressure, state.sessions, state.waist, state.measurements, state.muscleNotes, state.meals, state.intake].every((list) => list.length === 0);

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `evolve-backup-${isoDate(new Date())}.json`; a.click();
    URL.revokeObjectURL(url);
    setMessage({ ok: true, text: "Backup downloaded." });
  }
  async function restore(f: File | undefined) {
    if (!f) return;
    const text = f.size < 8_000_000 ? await f.text() : "";
    const { checkState } = await import("@/store/schema");
    const read = parseState(text), next = read && checkState(read);
    if (next) replaceState(next);
    setMessage(next ? { ok: true, text: "Backup restored." } : { ok: false, text: "That file is not an Evolve backup. Nothing was changed." });
  }

  return (
    <div className="max-w-2xl space-y-8">
      <p className="text-ink-soft">Your entries are kept in this browser. They go to a server only if you sign in to an account above. Without one, clearing the browser clears them too, so keep a backup.</p>
      <div className="flex flex-wrap gap-3">
        <Button look="secondary" onClick={download}>Download backup</Button>
        <Button look="secondary" onClick={() => file.current?.click()}>Restore from backup</Button>
        <input ref={file} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Backup file" onChange={(e) => { void restore(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {message && (message.ok ? <p role="status">{message.text}</p> : <Alert title="Not restored">{message.text}</Alert>)}
      <CheckField id="hide-calories" label="Hide calories" hint="Meals still show protein." checked={state.hideCalories} onChecked={setHideCalories} />
      <div>
        <p className="font-medium">Example entries</p>
        <p className="mb-3 text-sm text-ink-soft">{state.sample ? "Example entries are loaded. They are made up and are not yours." : "See how charts look with two weeks of made-up entries. A banner marks them on every page. Available only while you have no entries of your own."}</p>
        {state.sample ? <Button look="secondary" size="sm" onClick={() => loadExample(null)}>Remove example entries</Button> : <Button look="secondary" size="sm" disabled={!empty} onClick={() => loadExample(today)}>Load example entries</Button>}
      </div>
      <div className="border-t border-line pt-6">
        {asking ? (
          <Alert title="Erase everything in this browser?"><p>This cannot be undone. Download a backup first if you may want it.</p><div className="mt-3 flex gap-3"><Button size="sm" onClick={() => { resetState(); setAsking(false); setMessage({ ok: true, text: "Everything was erased." }); }}>Erase everything</Button><Button size="sm" look="secondary" onClick={() => setAsking(false)}>Keep it</Button></div></Alert>
        ) : <Button look="quiet" onClick={() => setAsking(true)}>Erase my data</Button>}
      </div>
      <ButtonLink href="/start" look="secondary">Go through the baseline again</ButtonLink>
    </div>
  );
}
