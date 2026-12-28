import type { Equipment } from "./profile";

export type MuscleId =
  | "chest"
  | "serratus"
  | "front-delts"
  | "side-delts"
  | "rear-delts"
  | "rotator-cuff"
  | "upper-traps"
  | "mid-traps"
  | "lats"
  | "biceps"
  | "triceps"
  | "forearms"
  | "abs"
  | "obliques"
  | "erectors"
  | "hip-flexors"
  | "glutes"
  | "glute-med"
  | "quads"
  | "hamstrings"
  | "adductors"
  | "calves"
  | "tibialis"
  | "neck";

export interface MusclePart {
  name: string;
  size: "major" | "minor";
  depth: "surface" | "deep";
}

export interface Muscle {
  id: MuscleId;
  name: string;
  parts: MusclePart[];
  /** What the muscle does, in plain words. */
  does: string;
  /** What it gives you outside the gym. */
  matters: string;
  /** Region on the body map. Side delts share the front shoulder shape. */
  region: string;
  /** Whether the weekly set target applies directly to it. */
  tracked: boolean;
}

export type Pattern =
  | "squat"
  | "hinge"
  | "single-leg"
  | "hip-bridge"
  | "knee-flexion"
  | "horizontal-press"
  | "vertical-press"
  | "horizontal-pull"
  | "vertical-pull"
  | "shoulder-raise"
  | "elbow-flexion"
  | "elbow-extension"
  | "calf-raise"
  | "trunk"
  | "carry"
  | "impact";

export interface Exercise {
  slug: string;
  name: string;
  pattern: Pattern;
  equipment: Equipment;
  /** Counted as one set each. */
  primary: MuscleId[];
  /** Counted as half a set each. */
  secondary: MuscleId[];
  /** Hold the joints steady; not counted. */
  stabilisers: MuscleId[];
  reps: [number, number];
  unit: "reps" | "seconds" | "metres";
  restSeconds: number;
  /** Smallest sensible step up, in kg, or null when progress comes from reps or a harder version. */
  stepKg: number | null;
  perSide: boolean;
}

export interface ExerciseDetail {
  setup: string;
  steps: string[];
  joints: string;
  errors: { wrong: string; fix: string }[];
  easier: string;
  harder: string;
}

export interface PlannedExercise {
  slug: string;
  sets: number;
}

export interface Session {
  id: string;
  name: string;
  focus: string;
  exercises: PlannedExercise[];
}
