"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusMark } from "@/components/evidence/status-mark";
import { Button } from "@/components/ui/button";
import { ScaleInput } from "@/components/ui/scale-input";
import { EXERCISES, EXERCISE_BY_SLUG } from "@/data/exercises";
import { METRIC_BY_ID, metricsFor } from "@/data/metrics";
import { MUSCLE_BY_ID } from "@/data/muscles";
import { EXPOSURE_COLOR, EXPOSURE_LABEL, LIMITED_BELOW, type Coverage } from "@/domain/coverage";
import { shortDate } from "@/domain/time";
import { weeklySets } from "@/domain/training";
import type { MuscleId } from "@/models/training";
import { saveMuscleNote } from "@/store/actions";
import type { PlanView } from "@/store/use-plan";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Muscles that most often work together with this one, counted over the exercise library. */
function partners(id: MuscleId): MuscleId[] {
  const count = new Map<MuscleId, number>();
  for (const e of EXERCISES) if (e.primary.includes(id)) for (const m of [...e.primary, ...e.secondary]) if (m !== id) count.set(m, (count.get(m) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m]) => m);
}

export function MusclePanel({ id, cover, view, onPick }: { id: MuscleId; cover: Coverage; view: PlanView; onPick: (m: MuscleId) => void }) {
  const muscle = MUSCLE_BY_ID[id], { state, today, profile, plan } = view, gear = profile.equipment.value;
  const main = EXERCISES.filter((e) => e.primary.includes(id)), fits = main.filter((e) => gear === "gym" || e.equipment === "bodyweight" || e.equipment === gear);
  const helpers = EXERCISES.filter((e) => e.secondary.includes(id)), planned = weeklySets(plan.week)[id] ?? 0, together = partners(id);
  const history = state.sessions.filter((s) => s.date <= today).flatMap((s) => {
    const work = Object.entries(s.sets).filter(([slug, sets]) => sets.length && (EXERCISE_BY_SLUG[slug]?.primary.includes(id) || EXERCISE_BY_SLUG[slug]?.secondary.includes(id)));
    return work.length ? [{ date: s.date, work }] : [];
  }).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const metrics = metricsFor(id);

  return (
    <div aria-live="polite">
      <h2 className="type-title">{muscle.name}</h2>
      <p className="mt-2">{muscle.does}</p>
      <p className="mt-1 text-ink-soft">{muscle.matters}</p>
      <ul className="mt-3 text-sm text-ink-soft">
        {muscle.parts.map((p) => <li key={p.name}>{p.name}{p.depth === "deep" && ", deep layer"}</li>)}
      </ul>

      <Block title="Your records">
        <p className="flex items-center gap-2 font-medium"><span className="size-3.5 shrink-0 rounded-full border border-ink/20" style={{ background: EXPOSURE_COLOR[cover.exposure] }} aria-hidden="true" />{EXPOSURE_LABEL[cover.exposure]}</p>
        <p className="nums mt-1 text-sm text-ink-soft">
          {cover.last ? `Last 7 days: ${plural(cover.direct, "direct set")} and ${plural(cover.indirect, "indirect set")}. Last recorded ${cover.last === today ? "today" : shortDate(cover.last)}.` : "No set that trains it has been logged yet."}
          {planned > 0 && ` Your plan holds ${plural(planned, "set")} a week, counting helpers as half.`}
        </p>
        {cover.exposure === "limited" && <p className="mt-1 text-sm text-ink-soft">Limited means under {LIMITED_BELOW} sets in the last week. It describes your log, not your muscle.</p>}
        {history.length > 0 && (
          <ul className="mt-3 border-t border-line text-sm">
            {history.map((h) => <li key={h.date} className="grid grid-cols-[4rem_1fr] border-b border-line py-2"><span className="nums text-ink-soft">{shortDate(h.date)}</span><span>{h.work.map(([slug, sets]) => `${EXERCISE_BY_SLUG[slug].name}, ${plural(sets.length, "set")}${EXERCISE_BY_SLUG[slug].primary.includes(id) ? "" : " (helper)"}`).join("; ")}</span></li>)}
          </ul>
        )}
      </Block>

      <Block title="Exercises">
        {fits.length > 0 ? <ul className="space-y-1.5">{fits.map((e) => <li key={e.slug}><Link className="link" href={`/training/exercises/${e.slug}`}>{e.name}</Link></li>)}</ul>
          : <p className="text-sm text-ink-soft">{main.length ? "The exercises aimed at it need other equipment than you listed." : "It works as a helper or stabiliser, so it has no exercise of its own."}</p>}
        {helpers.length > 0 && <p className="mt-2 text-sm text-ink-soft">Also helps in: {helpers.slice(0, 5).map((e, i) => <span key={e.slug}>{i > 0 && ", "}<Link className="link" href={`/training/exercises/${e.slug}`}>{e.name.toLowerCase()}</Link></span>)}.</p>}
        {together.length > 0 && <p className="mt-2 text-sm text-ink-soft">Works most often with: {together.map((m, i) => <span key={m}>{i > 0 && ", "}<button type="button" className="link" onClick={() => onPick(m)}>{MUSCLE_BY_ID[m].name.toLowerCase()}</button></span>)}.</p>}
      </Block>

      <Block title="How it feels today"><Soreness key={`${id}-${today}`} id={id} view={view} last={cover.recovery} /></Block>

      {metrics.length > 0 && !view.gentle && (
        <Block title="Measurements">
          {metrics.map((m) => {
            const list = state.measurements.filter((x) => METRIC_BY_ID[x.metric].id === m.id), first = list[0], last = list.at(-1);
            return <p key={m.id} className="nums text-sm">{last ? <><strong className="font-semibold">{m.label}: {last.value} {m.unit}</strong>, {shortDate(last.date)}{list.length > 1 && `. ${last.value - first.value >= 0 ? "+" : ""}${(last.value - first.value).toFixed(1)} ${m.unit} since ${shortDate(first.date)}`}.</> : <><StatusMark status="missing" className="mr-1.5" />{m.label}: not measured.</>}</p>;
          })}
          <p className="mt-1 text-sm text-ink-soft">A tape cannot tell muscle from fat or water. <Link className="link" href="/health#measurements">Add a measurement</Link></p>
        </Block>
      )}
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-6 border-t border-line pt-4"><h3 className="type-subheading mb-2">{title}</h3>{children}</section>;
}

function Soreness({ id, view, last }: { id: MuscleId; view: PlanView; last: Coverage["recovery"] }) {
  const { today, state } = view, now = state.muscleNotes.find((n) => n.date === today && n.muscle === id);
  const [note, setNote] = useState(now?.note ?? "");
  const save = (soreness: number | undefined) => saveMuscleNote(today, id, soreness === undefined ? null : { soreness, note: note.trim() || undefined });
  return (
    <>
      <ScaleInput name="muscle-soreness" label="Soreness" low="none" high="severe" value={now?.soreness} onValue={save} />
      {now ? (
        <div className="mt-3 flex items-end gap-2">
          <label className="grow text-sm font-medium">Note<input className="mt-1 min-h-11 w-full rounded-md border border-control bg-paper px-3 font-normal" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <Button look="secondary" disabled={(now.note ?? "") === note.trim()} onClick={() => save(now.soreness)}>Save</Button>
        </div>
      ) : last && <p className="nums mt-2 text-sm text-ink-soft">Last noted {shortDate(last.date)}: {last.soreness} of 5{last.note ? `, “${last.note}”` : ""}.</p>}
      {(now?.soreness ?? 0) >= 4 && <p className="mt-2 text-sm">Train around it today. Sharp pain, swelling or pain that lasts beyond a week is a reason to see a physiotherapist or doctor.</p>}
    </>
  );
}
