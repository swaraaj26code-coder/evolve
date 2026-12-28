"use client";

import { exampleEntries } from "@/domain/example";
import type { BloodPressureReading, DayLog, EvolveState, HealthMeasurement, IntakeEntry, MuscleNote, SavedMeal, SessionLog, SetLog } from "@/models/log";
import type { MealSlot } from "@/models/food";
import type { AnswerKey, Answers } from "@/models/profile";
import { INITIAL_STATE } from "./storage";
import { updateState } from "./use-evolve";

const EMPTY_DAY: DayLog = { done: [] };

export function setAnswer<K extends AnswerKey>(key: K, value: Answers[K] | undefined) {
  updateState((s) => {
    const answers = { ...s.answers };
    if (value === undefined) delete answers[key];
    else answers[key] = value;
    return { ...s, answers };
  });
}

export function saveAnswers(answers: Answers) {
  updateState((s) => ({ ...s, answers }));
}

export function finishBaseline(answers: Answers, today: string) {
  updateState((s) => ({ ...s, answers, baselineDone: true, startedOn: s.startedOn ?? today }));
}

export function setStartDate(date: string | null) {
  updateState((s) => ({ ...s, startedOn: date }));
}

export function updateDay(date: string, change: Partial<DayLog>) {
  updateState((s) => {
    const day: DayLog = { ...(s.days[date] ?? EMPTY_DAY), ...change };
    for (const key of Object.keys(day) as (keyof DayLog)[]) if (day[key] === undefined) delete day[key];
    return { ...s, days: { ...s.days, [date]: day } };
  });
}

export function toggleDone(date: string, id: string) {
  updateState((s) => {
    const day = s.days[date] ?? EMPTY_DAY;
    const done = day.done.includes(id) ? day.done.filter((d) => d !== id) : [...day.done, id];
    return { ...s, days: { ...s.days, [date]: { ...day, done } } };
  });
}

export function addBloodPressure(reading: Omit<BloodPressureReading, "id">) {
  const id = `${reading.date}T${reading.time}-${reading.systolic}-${reading.diastolic}`;
  updateState((s) => ({
    ...s,
    bloodPressure: [...s.bloodPressure.filter((r) => r.id !== id), { ...reading, id }].sort((a, b) =>
      `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`),
    ),
  }));
}

export function removeBloodPressure(id: string) {
  updateState((s) => ({ ...s, bloodPressure: s.bloodPressure.filter((r) => r.id !== id) }));
}

export function addWaist(date: string, cm: number) {
  updateState((s) => ({
    ...s,
    answers: { ...s.answers, waistCm: cm },
    waist: [...s.waist.filter((w) => w.date !== date), { date, cm }].sort((a, b) => a.date.localeCompare(b.date)),
  }));
}

function withSession(sessions: SessionLog[], date: string, sessionId: string, change: (log: SessionLog) => SessionLog): SessionLog[] {
  const existing = sessions.find((l) => l.date === date && l.sessionId === sessionId);
  const next = change(existing ?? { date, sessionId, sets: {} });
  return existing ? sessions.map((l) => (l === existing ? next : l)) : [...sessions, next];
}

export function saveSet(date: string, sessionId: string, slug: string, index: number, set: SetLog | null) {
  updateState((s) => ({
    ...s,
    sessions: withSession(s.sessions, date, sessionId, (log) => {
      const sets = [...(log.sets[slug] ?? [])];
      if (set) sets[index] = set;
      else sets.splice(index, 1);
      return { ...log, sets: { ...log.sets, [slug]: sets.filter(Boolean) } };
    }),
  }));
}

export function finishSession(date: string, sessionId: string, effort: number | undefined, minutes: number | undefined, notes?: string) {
  updateState((s) => {
    const day = s.days[date] ?? EMPTY_DAY;
    return {
      ...s,
      sessions: withSession(s.sessions, date, sessionId, (log) => ({ ...log, effort, minutes, notes: notes?.trim() || undefined })),
      days: { ...s.days, [date]: { ...day, done: day.done.includes("train") ? day.done : [...day.done, "train"] } },
    };
  });
}

export function setPrice(foodId: string, price: number | undefined) {
  updateState((s) => {
    const prices = { ...s.prices };
    if (price === undefined) delete prices[foodId];
    else prices[foodId] = price;
    return { ...s, prices };
  });
}

export function setHideCalories(hideCalories: boolean) {
  updateState((s) => ({ ...s, hideCalories }));
}

export function replaceState(next: EvolveState) {
  updateState(() => next);
}

export function resetState() {
  updateState(() => ({ ...INITIAL_STATE }));
}

/** Made-up entries for trying the charts. `sample` puts a banner on every page. Null removes them. */
export function loadExample(today: string | null) {
  updateState((s) => ({ ...s, ...NO_ENTRIES, ...(today ? { ...exampleEntries(today), sample: true } : {}) }));
}

const NO_ENTRIES = { days: {}, bloodPressure: [], waist: [], sessions: [], measurements: [], muscleNotes: [], intake: [], sample: false } satisfies Partial<EvolveState>;

const newId = () => crypto.randomUUID();
const byDate = <T extends { date: string }>(list: T[]) => list.sort((a, b) => a.date.localeCompare(b.date));

export function addMeasurement(entry: Omit<HealthMeasurement, "id">) {
  updateState((s) => ({ ...s, measurements: byDate([...s.measurements, { ...entry, id: newId() }]) }));
}

export function removeMeasurement(id: string) {
  updateState((s) => ({ ...s, measurements: s.measurements.filter((m) => m.id !== id) }));
}

/** One note for a muscle on a day; null takes it away. */
export function saveMuscleNote(date: string, muscle: MuscleNote["muscle"], note: Omit<MuscleNote, "date" | "muscle"> | null) {
  updateState((s) => {
    const rest = s.muscleNotes.filter((n) => n.date !== date || n.muscle !== muscle);
    return { ...s, muscleNotes: note ? byDate([...rest, { date, muscle, ...note }]) : rest };
  });
}

/** Saves a new meal, or replaces the one with the same id. Returns the id. */
export function saveMeal(meal: Omit<SavedMeal, "id"> & { id?: string }): string {
  const id = meal.id ?? newId();
  updateState((s) => {
    const next = { ...meal, id };
    return { ...s, meals: s.meals.some((m) => m.id === id) ? s.meals.map((m) => (m.id === id ? next : m)) : [...s.meals, next] };
  });
  return id;
}

export function removeMeal(id: string) {
  updateState((s) => ({ ...s, meals: s.meals.filter((m) => m.id !== id), mealPlan: Object.fromEntries(Object.entries(s.mealPlan).filter(([, meal]) => meal !== id)) }));
}

/** Puts a saved meal on a day, or gives the place back to the menu. */
export function planMeal(date: string, slot: MealSlot, mealId: string | null) {
  updateState((s) => {
    const mealPlan = { ...s.mealPlan };
    if (mealId) mealPlan[`${date}:${slot}`] = mealId;
    else delete mealPlan[`${date}:${slot}`];
    return { ...s, mealPlan };
  });
}

/** Records something eaten outside the planned meals. A copy, so later edits to the meal do not rewrite the past. */
export function addIntake(entry: Omit<IntakeEntry, "id">) {
  updateState((s) => ({ ...s, intake: byDate([...s.intake, { ...entry, id: newId() }]) }));
}

export function removeIntake(id: string) {
  updateState((s) => ({ ...s, intake: s.intake.filter((e) => e.id !== id) }));
}
