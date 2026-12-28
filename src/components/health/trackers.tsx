"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NumberField } from "@/components/ui/field";
import { LineChart, type Point } from "@/components/ui/line-chart";
import { Alert, EmptyState, Loading } from "@/components/ui/states";
import { averagePressure, bmiBand, classifyAha, classifyEsc, classifyWaist, latestWaist, WAIST_CUTS, weeklyTrend } from "@/domain/health";
import { bmi } from "@/domain/energy";
import { addDays, shortDate, toClock } from "@/domain/time";
import type { DayLog } from "@/models/log";
import { addBloodPressure, addWaist, removeBloodPressure, setAnswer, updateDay } from "@/store/actions";
import { usePlan } from "@/store/use-plan";

const outside = (v: number | undefined, lo: number, hi: number, what: string) => (v !== undefined && (v < lo || v > hi) ? `Check this: ${what} is usually between ${lo} and ${hi}.` : null);

function series(days: Record<string, DayLog>, key: "weightKg" | "restingHr"): Point[] {
  return Object.entries(days).filter(([, d]) => d[key] !== undefined).map(([date, d]) => ({ date, value: d[key]! })).sort((a, b) => a.date.localeCompare(b.date)).slice(-60);
}

export function PressureTracker() {
  const view = usePlan();
  const [sys, setSys] = useState<number>();
  const [dia, setDia] = useState<number>();
  const [pulse, setPulse] = useState<number>();
  const [saved, setSaved] = useState("");
  if (!view) return <Loading />;
  const { state, today } = view;
  const week = state.bloodPressure.filter((r) => r.date >= addDays(today, -6));
  const days = new Set(week.map((r) => r.date)).size;
  const mean = averagePressure(week);
  const latest = state.bloodPressure.at(-1);
  const severe = latest && latest.date === today && classifyEsc(latest.systolic, latest.diastolic).level === "severe";
  const errors = [outside(sys, 70, 250, "the upper number"), outside(dia, 40, 150, "the lower number"), sys && dia && dia >= sys ? "The lower number must be below the upper number." : null];
  const ready = sys && dia && !errors.some(Boolean) && !outside(pulse, 30, 220, "pulse");
  return (
    <>
      {severe && <div className="mb-6"><Alert title={`${latest.systolic}/${latest.diastolic} is very high`}>If you also have chest pain, breathlessness, back pain, weakness, numbness, a change in vision or trouble speaking, call 112 now. If you feel well, sit quietly for five minutes and measure again. If it is still this high, contact a doctor today.</Alert></div>}
      {mean ? (
        <div className="mb-8">
          <p className="type-display nums">{mean.systolic}/{mean.diastolic} <span className="type-subheading font-normal text-ink-soft">mmHg, last 7 days</span></p>
          <p className="mt-2">{classifyEsc(mean.systolic, mean.diastolic).label} on the European scale. {classifyAha(mean.systolic, mean.diastolic).label} on the American scale.</p>
          <p className="mt-1 max-w-[42rem] text-sm text-ink-soft">{days < 3 ? `From ${week.length} reading${week.length === 1 ? "" : "s"} on ${days} day${days === 1 ? "" : "s"}. Three to seven days give a fair average.` : `From ${week.length} readings on ${days} days.`} A home average of 135/85 or more is a reason to see a doctor. The app cannot diagnose anything.</p>
        </div>
      ) : <div className="mb-8"><EmptyState title="No readings in the last 7 days">Use a validated upper-arm monitor. Sit for five minutes with your back and arm supported, and avoid tea, coffee, tobacco and exercise for 30 minutes before. Take two readings, morning and evening.</EmptyState></div>}
      <form className="max-w-2xl" noValidate onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        const now = new Date();
        addBloodPressure({ date: today, time: toClock(now.getHours() * 60 + now.getMinutes()), systolic: sys, diastolic: dia, pulse });
        setSaved(`Saved ${sys}/${dia}.`); setSys(undefined); setDia(undefined); setPulse(undefined);
      }}>
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField id="sys" label="Upper number" unit="mmHg" value={sys} onValue={setSys} error={errors[0]} />
          <NumberField id="dia" label="Lower number" unit="mmHg" value={dia} onValue={setDia} error={errors[1] ?? errors[2] ?? null} />
          <NumberField id="bp-pulse" label="Pulse, if shown" unit="bpm" value={pulse} onValue={setPulse} error={outside(pulse, 30, 220, "pulse")} />
        </div>
        <Button type="submit" className="mt-4" disabled={!ready}>Save reading</Button>
        <span role="status" className="ml-4 text-sm">{saved}</span>
      </form>
      {state.bloodPressure.length > 0 && (
        <details className="mt-6 max-w-2xl"><summary className="link">All readings ({state.bloodPressure.length})</summary>
          <ul className="mt-3 border-t border-line">{[...state.bloodPressure].reverse().map((r) => <li key={r.id} className="flex items-center justify-between border-b border-line"><span className="nums">{shortDate(r.date)}, {r.time}: {r.systolic}/{r.diastolic}{r.pulse && `, pulse ${r.pulse}`}</span><Button look="quiet" aria-label={`Remove ${r.systolic}/${r.diastolic} from ${shortDate(r.date)}`} onClick={() => removeBloodPressure(r.id)}>Remove</Button></li>)}</ul>
        </details>
      )}
    </>
  );
}

function DayNumber({ field, id, label, hint, unit, lo, hi }: { field: "restingHr" | "weightKg"; id: string; label: string; hint: string; unit: string; lo: number; hi: number }) {
  const view = usePlan()!;
  const [value, setValue] = useState<number | undefined>(view.state.days[view.today]?.[field]);
  const [saved, setSaved] = useState(false);
  const error = outside(value, lo, hi, label.toLowerCase());
  return (
    <form className="mt-6 flex max-w-md items-end gap-3" noValidate onSubmit={(e) => { e.preventDefault(); if (value === undefined || error) return; updateDay(view.today, { [field]: value }); if (field === "weightKg") setAnswer("weightKg", value); setSaved(true); }}>
      <NumberField wrapperClass="grow" id={id} label={label} hint={hint} unit={unit} step="0.1" value={value} onValue={(v) => { setValue(v); setSaved(false); }} error={error} />
      <Button type="submit" disabled={value === undefined || !!error}>{saved ? "Saved" : "Save"}</Button>
    </form>
  );
}

export function HeartRateTracker() {
  const view = usePlan();
  if (!view) return <Loading />;
  const points = series(view.state.days, "restingHr");
  const high = points.slice(-3).length === 3 && points.slice(-3).every((p) => p.value > 100);
  return (
    <>
      {high && <div className="mb-6"><Alert title="Three readings above 100">Please see a doctor. Go at once if you also have chest pain, breathlessness or dizziness.</Alert></div>}
      {points.length > 1 ? <LineChart points={points} unit="bpm" label="Resting heart rate" /> : <EmptyState title="Not enough readings for a trend">Take your pulse for 60 seconds before getting up. Your own trend matters more than one number.</EmptyState>}
      <DayNumber key={view.today} field="restingHr" id="rhr" label="This morning" hint="Before getting up" unit="bpm" lo={30} hi={180} />
    </>
  );
}

export function WaistTracker() {
  const view = usePlan();
  const [cm, setCm] = useState<number>();
  if (!view) return <Loading />;
  if (view.gentle) return <EmptyState title="Body measurements are off">You told us about an eating disorder, so this section stays closed.</EmptyState>;
  const last = latestWaist(view.state.waist);
  const value = last?.cm ?? view.profile.waistCm.value;
  const sex = view.profile.sex.value;
  const ratio = value ? value / view.profile.heightCm.value : null;
  const band = value && sex ? classifyWaist(value, sex) : null;
  const error = outside(cm, 50, 180, "a waist in cm");
  return (
    <>
      {value ? (
        <p className="max-w-[42rem] text-lg">
          <strong className="font-semibold">{value} cm</strong>, {ratio! < 0.5 ? "less than half your height, which is where you want it." : "half your height or more. The plan will not add weight until this comes down."}
          {band === "watch" && sex && ` Indian guidance suggests watching it from ${WAIST_CUTS[sex].watch} cm.`}
          {band === "act" && sex && ` Indian guidance advises action from ${WAIST_CUTS[sex].act} cm, so mention it to a doctor.`}
        </p>
      ) : <EmptyState title="Waist not measured">Stand relaxed, breathe out gently, and pass the tape midway between your lowest rib and the top of your hip bone. It decides whether adding weight makes sense.</EmptyState>}
      {view.state.waist.length > 1 && <div className="mt-6"><LineChart points={view.state.waist.map((w) => ({ date: w.date, value: w.cm }))} unit="cm" label="Waist" digits={1} /></div>}
      <form className="mt-6 flex max-w-md items-end gap-3" noValidate onSubmit={(e) => { e.preventDefault(); if (!cm || error) return; addWaist(view.today, cm); setCm(undefined); }}>
        <NumberField wrapperClass="grow" id="waist-cm" label="New measurement" hint="Every four weeks is enough" unit="cm" step="0.5" value={cm} onValue={setCm} error={error} />
        <Button type="submit" disabled={!cm || !!error}>Save</Button>
      </form>
    </>
  );
}

export function WeightTracker() {
  const view = usePlan();
  if (!view) return <Loading />;
  if (view.gentle) return <EmptyState title="Body measurements are off">You told us about an eating disorder, so this section stays closed.</EmptyState>;
  const { state, today, profile } = view;
  const trend = weeklyTrend(state.days, today, "weightKg", Array.from({ length: 14 }, (_, i) => addDays(today, -i)));
  const index = bmi(profile.weightKg.value, profile.heightCm.value);
  const band = bmiBand(index);
  const points = series(state.days, "weightKg");
  return (
    <>
      <p className="max-w-[42rem]">BMI {index.toFixed(1)}: {band.label.toLowerCase()}. {band.note} It cannot tell muscle from fat, so read it with your waist.</p>
      {trend.perWeek !== null && <p className="mt-2 text-lg">{Math.abs(trend.perWeek) < 0.25 ? "Steady" : trend.perWeek > 0 ? "Rising" : "Falling"}: {trend.perWeek > 0 ? "+" : ""}{trend.perWeek.toFixed(2)} kg a week.</p>}
      <div className="mt-6">{points.length > 1 ? <LineChart points={points} unit="kg" label="Weight" digits={1} /> : <EmptyState title="Two weeks show a trend">Weigh in on three mornings a week, after the toilet and before breakfast. Single days swing by a kilogram or more.</EmptyState>}</div>
      <DayNumber key={today} field="weightKg" id="weight-kg" label="This morning" hint="Before breakfast" unit="kg" lo={35} hi={250} />
    </>
  );
}
