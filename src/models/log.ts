import type { MetricId } from "@/data/metrics";
import type { MuscleId } from "./training";
import type { Answers } from "./profile";

/** One day's check-in and ticked items. Keys are ISO dates (YYYY-MM-DD). */
export interface DayLog {
  done: string[];
  sleepHours?: number;
  energy?: number;
  soreness?: number;
  weightKg?: number;
  restingHr?: number;
  steps?: number;
}

export interface BloodPressureReading {
  id: string;
  date: string;
  time: string;
  systolic: number;
  diastolic: number;
  pulse?: number;
}

export interface WaistReading {
  date: string;
  cm: number;
}

export interface SetLog {
  kg: number;
  reps: number;
  /** Repetitions in reserve: how many more could have been done with good form. */
  rir: number;
}

export interface SessionLog {
  date: string;
  sessionId: string;
  sets: Record<string, SetLog[]>;
  /** How hard the whole session felt, 1 to 10. */
  effort?: number;
  minutes?: number;
  notes?: string;
}

/** Who or what produced a health number. */
export type Provenance = "self" | "device" | "lab" | "clinician";

/** A dated health number other than the daily check-in, blood pressure and waist. */
export interface HealthMeasurement {
  id: string;
  date: string;
  metric: MetricId;
  value: number;
  source: Provenance;
  method: string;
  /** The person says they checked it against the report or a second reading. */
  verified: boolean;
}

/** How one muscle felt on one day. An observation, never a diagnosis. */
export interface MuscleNote {
  date: string;
  muscle: MuscleId;
  soreness: number;
  note?: string;
}

export type CookMethod = "raw" | "boiled" | "steamed" | "pressure" | "roasted" | "sauteed" | "fried";

export interface BuildItem {
  food: string;
  grams: number;
  /** Which weight was put on the scale. */
  basis: "raw" | "cooked";
  method: CookMethod;
}

export interface SavedMeal {
  id: string;
  name: string;
  items: BuildItem[];
}

export interface IntakeEntry extends SavedMeal {
  date: string;
}

export interface EvolveState {
  version: 1;
  answers: Answers;
  baselineDone: boolean;
  startedOn: string | null;
  days: Record<string, DayLog>;
  bloodPressure: BloodPressureReading[];
  waist: WaistReading[];
  sessions: SessionLog[];
  measurements: HealthMeasurement[];
  muscleNotes: MuscleNote[];
  meals: SavedMeal[];
  /** Saved meals put in place of the menu. Key: `${date}:${slot}`. */
  mealPlan: Record<string, string>;
  /** Food eaten outside the planned meals. */
  intake: IntakeEntry[];
  /** The person's own prices, rupees per kg or litre, by food id. */
  prices: Record<string, number>;
  hideCalories: boolean;
  /** True while clearly labelled example entries are loaded. */
  sample: boolean;
}
