import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { exerciseFor, TEMPLATES, WEEK_PLANS, type DayKind } from "@/data/sessions";
import { PHASES, type Phase } from "@/data/phases";
import type { SetLog } from "@/models/log";
import type { Equipment, Experience, Profile } from "@/models/profile";
import type { Exercise, MuscleId, Session } from "@/models/training";

export function phaseForWeek(week: number, experience: Experience): Phase {
  // Someone who has trained regularly for six months skips the two introductory phases.
  const offset = experience === "regular" ? PHASES[2].fromWeek - 1 : experience === "some" ? PHASES[1].fromWeek - 1 : 0;
  const w = Math.max(1, week) + offset;
  return PHASES.findLast((p) => w >= p.fromWeek) ?? PHASES[0];
}

export function buildSession(templateId: string, equipment: Equipment, phase: Phase): Session {
  const template = TEMPLATES[templateId];
  return {
    id: template.id,
    name: template.name,
    focus: template.focus,
    exercises: template.slots.map((s) => ({
      slug: exerciseFor(s, equipment),
      sets: s.tier === "main" ? phase.setsMain : phase.setsSupport,
    })),
  };
}

/** The strength phase works in the lower half of the range for anything loaded in kilograms. */
export function inPhase(exercise: Exercise, phase: Phase): Exercise {
  const [low, high] = exercise.reps;
  return phase.id === "strength" && exercise.stepKg && exercise.unit === "reps" ? { ...exercise, reps: [low, Math.round((low + high) / 2)] } : exercise;
}

export interface PlannedDay {
  kind: DayKind["kind"];
  session: Session | null;
}

export function planWeek(profile: Profile, phase: Phase): PlannedDay[] {
  return WEEK_PLANS[profile.daysPerWeek.value].map((day) =>
    day.kind === "strength"
      ? { kind: "strength", session: buildSession(day.template, profile.equipment.value, phase) }
      : { kind: day.kind, session: null },
  );
}

/** Weekly sets for each muscle: a set counts 1 for the main muscles and ½ for the helpers. */
export function weeklySets(week: PlannedDay[]): Record<MuscleId, number> {
  const totals = {} as Record<MuscleId, number>;
  for (const day of week) {
    for (const item of day.session?.exercises ?? []) {
      const exercise = EXERCISE_BY_SLUG[item.slug];
      for (const m of exercise.primary) totals[m] = (totals[m] ?? 0) + item.sets;
      for (const m of exercise.secondary) totals[m] = (totals[m] ?? 0) + item.sets / 2;
    }
  }
  return totals;
}

/** Warm-up plus work and rest for every set. */
export function sessionMinutes(session: Session): number {
  const warmUp = 6;
  const work = session.exercises.reduce((sum, item) => {
    const e = EXERCISE_BY_SLUG[item.slug];
    const effort = e.unit === "seconds" ? e.reps[1] : e.unit === "metres" ? 40 : e.reps[1] * 3.2;
    const sides = e.perSide ? 2 : 1;
    return sum + item.sets * (effort * sides + e.restSeconds);
  }, 0);
  return Math.round((warmUp + work / 60) / 5) * 5;
}

export type Advice =
  | { action: "start"; text: string }
  | { action: "add-load"; kg: number; text: string }
  | { action: "add-reps"; text: string }
  | { action: "repeat"; text: string }
  | { action: "reduce"; kg: number; text: string };

/**
 * Double progression: add repetitions inside the range first, then add the smallest step of weight.
 * Looks only at the most recent session of this exercise.
 */
export function nextTarget(exercise: Exercise, last: SetLog[] | undefined, targetRir: number): Advice {
  const [low, high] = exercise.reps;
  const unit = exercise.unit === "reps" ? "repetitions" : exercise.unit;
  if (!last || last.length === 0) {
    return {
      action: "start",
      text: `Find a weight you can move for ${low} to ${high} ${unit} with ${targetRir} still in reserve. Write down what you did.`,
    };
  }
  const kg = Math.max(...last.map((s) => s.kg));
  const worst = Math.min(...last.map((s) => s.reps));
  const leastReserve = Math.min(...last.map((s) => s.rir));

  if (worst < low && leastReserve <= 1) {
    if (exercise.stepKg && kg > 0) {
      const lighter = Math.max(0, roundTo(kg * 0.92, 0.5));
      return { action: "reduce", kg: lighter, text: `Below ${low} ${unit} with little in reserve. Use ${lighter} kg next time.` };
    }
    return { action: "repeat", text: "Use the easier version until every set reaches the bottom of the range." };
  }
  if (worst >= high && leastReserve >= Math.max(1, targetRir - 1)) {
    if (exercise.stepKg) {
      const heavier = roundTo(kg + exercise.stepKg, 0.5);
      return { action: "add-load", kg: heavier, text: `Every set reached ${high}. Use ${heavier} kg next time and start again near ${low}.` };
    }
    return { action: "add-reps", text: `Every set reached ${high}. Move to the harder version next time.` };
  }
  if (leastReserve === 0) {
    return { action: "repeat", text: "Repeat the same weight and leave at least one repetition in reserve." };
  }
  return { action: "add-reps", text: `Keep ${kg > 0 ? `${kg} kg` : "the same version"} and add one or two ${unit} to your lowest set.` };
}

function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}
