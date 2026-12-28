import { z } from "zod";
import { FOOD_BY_ID } from "@/data/foods";
import { METRIC_BY_ID } from "@/data/metrics";
import { MUSCLE_BY_ID } from "@/data/muscles";
import type { EvolveState } from "@/models/log";
import type { MuscleId } from "@/models/training";

/**
 * The full shape of saved data, for anything that arrives from outside: a backup file or the network.
 * Unknown keys are dropped and every list has a ceiling.
 */
const date = z.iso.date(), clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/), id = z.string().min(1).max(80), text = z.string().max(2000), name = z.string().trim().min(1).max(120);
const num = (min: number, max: number) => z.number().min(min).max(max);
const muscle = z.string().refine((v): v is MuscleId => Object.hasOwn(MUSCLE_BY_ID, v)), food = z.string().refine((v) => Object.hasOwn(FOOD_BY_ID, v));
const items = z.array(z.object({ food, grams: num(0, 5000), basis: z.enum(["raw", "cooked"]), method: z.enum(["raw", "boiled", "steamed", "pressure", "roasted", "sauteed", "fried"]) })).max(60);

const answers = z.object({
  age: num(1, 120), sex: z.enum(["male", "female"]), heightCm: num(50, 260), weightKg: num(20, 400), waistCm: num(30, 250), goal: z.enum(["balanced", "gain", "lose"]),
  eggs: z.boolean(), dairy: z.boolean(), soy: z.boolean(), whey: z.boolean(), allergies: z.array(z.enum(["egg", "dairy", "soy", "gluten", "peanut", "treenut", "sesame"])).max(7),
  gutSymptoms: z.boolean(), reflux: z.boolean(), teaWithMeals: z.boolean(), budgetPerDay: num(0, 100000), cookMinutes: num(0, 600),
  city: z.enum(["thane", "mumbai", "pune", "delhi", "bengaluru", "hyderabad", "chennai", "kolkata", "ahmedabad"]), wake: clock, workStart: clock, workEnd: clock, commuteMinutes: num(0, 600), trainAt: clock, sleepHours: num(0, 24), steps: num(0, 100000),
  experience: z.enum(["none", "some", "regular"]), daysPerWeek: z.union([z.literal(2), z.literal(3), z.literal(4)]), equipment: z.enum(["gym", "dumbbells", "bodyweight"]),
  bloodPressureKnown: z.boolean(), reportsSeen: z.boolean(), screening: z.array(id).max(40), pregnant: z.boolean(),
}).partial();

export const stateSchema = z.object({
  version: z.literal(1),
  answers,
  baselineDone: z.boolean().default(false),
  startedOn: date.nullable().default(null),
  days: z.record(date, z.object({ done: z.array(id).max(40), sleepHours: num(0, 24).optional(), energy: num(1, 5).optional(), soreness: num(1, 5).optional(), weightKg: num(1, 400).optional(), restingHr: num(20, 260).optional(), steps: num(0, 200000).optional() })),
  bloodPressure: z.array(z.object({ id, date, time: clock, systolic: num(40, 320), diastolic: num(20, 220), pulse: num(20, 260).optional() })).max(20000),
  waist: z.array(z.object({ date, cm: num(30, 250) })).max(5000).default([]),
  sessions: z.array(z.object({ date, sessionId: id, sets: z.record(id, z.array(z.object({ kg: num(0, 1000), reps: num(0, 5000), rir: num(0, 50) })).max(50)), effort: num(0, 10).optional(), minutes: num(0, 1440).optional(), notes: text.optional() })).max(10000),
  measurements: z.array(z.object({ id, date, metric: z.string(), value: z.number(), source: z.enum(["self", "device", "lab", "clinician"]), method: z.string().max(120), verified: z.boolean() })
    .refine((m) => { const known = Object.hasOwn(METRIC_BY_ID, m.metric) ? METRIC_BY_ID[m.metric as keyof typeof METRIC_BY_ID] : null; return !!known && m.value >= known.min && m.value <= known.max; })).max(20000).default([]),
  muscleNotes: z.array(z.object({ date, muscle, soreness: num(1, 5), note: text.optional() })).max(20000).default([]),
  meals: z.array(z.object({ id, name, items })).max(500).default([]),
  mealPlan: z.record(z.string().regex(/^\d{4}-\d\d-\d\d:(breakfast|lunch|snack|dinner)$/), id).default({}),
  intake: z.array(z.object({ id, date, name, items })).max(20000).default([]),
  prices: z.record(id, num(0, 1000000)).default({}),
  hideCalories: z.boolean().default(false),
  sample: z.boolean().default(false),
});

export function checkState(value: unknown): EvolveState | null {
  const result = stateSchema.safeParse(value);
  return result.success ? (result.data as EvolveState) : null;
}
