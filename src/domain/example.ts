import type { DayLog, EvolveState, SessionLog } from "@/models/log";
import { addDays } from "./time";

const LIFTS: Record<string, [slug: string, kg: number, reps: number][]> = {
  "upper-a": [["dumbbell-bench-press", 16, 9], ["seated-cable-row", 40, 10], ["lat-pulldown", 40, 9], ["lateral-raise", 6, 13]],
  "lower-a": [["back-squat", 50, 8], ["romanian-deadlift", 50, 9], ["seated-leg-curl", 30, 11], ["calf-raise", 20, 14]],
};

/** Six weeks of invented entries. They only ever appear with the example banner on. */
export function exampleEntries(today: string): Pick<EvolveState, "days" | "bloodPressure" | "waist" | "sessions" | "measurements" | "muscleNotes" | "intake"> {
  const days: Record<string, DayLog> = {};
  for (let i = 41; i >= 0; i--) {
    const wave = Math.sin(i * 1.7);
    days[addDays(today, -i)] = { done: [], sleepHours: Math.round((7 + wave * 0.7) * 2) / 2, energy: wave > 0 ? 4 : 3, soreness: i % 4 === 1 ? 3 : 2, weightKg: Math.round((62 + wave * 0.4) * 10) / 10, restingHr: Math.round(64 + wave * 3) };
  }
  const sessions = Array.from({ length: 12 }, (_, k): SessionLog => {
    const sessionId = k % 2 ? "lower-a" : "upper-a", step = Math.floor(k / 2);
    const sets = Object.fromEntries(LIFTS[sessionId].map(([slug, kg, reps]) => [slug, [0, 1, 2].map((n) => ({ kg: kg + Math.floor(step / 2) * 2, reps: reps + (step % 2) - (n === 2 ? 1 : 0), rir: 2 }))]));
    return { date: addDays(today, -40 + Math.round(k * 3.5)), sessionId, sets, effort: 6 + (k % 3), minutes: 50 };
  });
  return {
    days, sessions,
    bloodPressure: Array.from({ length: 7 }, (_, i) => ({ id: `example-${i}`, date: addDays(today, i - 6), time: "07:00", systolic: 116 + ((i * 5) % 7), diastolic: 74 + ((i * 3) % 5) })),
    waist: [{ date: addDays(today, -40), cm: 81 }, { date: addDays(today, -12), cm: 80.5 }],
    measurements: [-40, -12].map((d, i) => ({ id: `example-arm-${i}`, date: addDays(today, d), metric: "upper-arm" as const, value: 29.5 + i * 0.5, source: "self" as const, method: "Tape measure", verified: false })),
    muscleNotes: [{ date: addDays(today, -1), muscle: "quads", soreness: 3 }],
    intake: [],
  };
}
