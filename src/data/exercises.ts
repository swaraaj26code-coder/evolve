import type { Exercise } from "@/models/training";

type Row = Omit<Exercise, "unit" | "perSide"> & Partial<Pick<Exercise, "unit" | "perSide">>;

const rows: Row[] = [
  // Squat
  { slug: "back-squat", name: "Barbell back squat", pattern: "squat", equipment: "gym", primary: ["quads", "glutes"], secondary: ["adductors", "erectors"], stabilisers: ["abs", "obliques", "mid-traps"], reps: [6, 10], restSeconds: 150, stepKg: 2.5 },
  { slug: "goblet-squat", name: "Goblet squat", pattern: "squat", equipment: "dumbbells", primary: ["quads", "glutes"], secondary: ["adductors"], stabilisers: ["abs", "erectors", "forearms"], reps: [8, 15], restSeconds: 120, stepKg: 2 },
  { slug: "slow-squat", name: "Slow squat with a backpack", pattern: "squat", equipment: "bodyweight", primary: ["quads", "glutes"], secondary: ["adductors"], stabilisers: ["abs", "erectors"], reps: [12, 25], restSeconds: 90, stepKg: 2 },
  { slug: "leg-press", name: "Leg press", pattern: "squat", equipment: "gym", primary: ["quads", "glutes"], secondary: ["adductors"], stabilisers: ["hamstrings"], reps: [8, 15], restSeconds: 120, stepKg: 5 },
  { slug: "step-up", name: "Step-up", pattern: "single-leg", equipment: "bodyweight", primary: ["quads", "glutes"], secondary: ["hamstrings"], stabilisers: ["glute-med", "calves", "abs"], reps: [8, 15], restSeconds: 90, stepKg: 2, perSide: true },

  // Single leg
  { slug: "split-squat", name: "Rear-foot-raised split squat", pattern: "single-leg", equipment: "bodyweight", primary: ["quads", "glutes"], secondary: ["adductors"], stabilisers: ["glute-med", "calves", "abs"], reps: [8, 15], restSeconds: 90, stepKg: 2, perSide: true },

  // Hinge
  { slug: "romanian-deadlift", name: "Romanian deadlift", pattern: "hinge", equipment: "gym", primary: ["hamstrings", "glutes"], secondary: ["erectors", "adductors"], stabilisers: ["lats", "mid-traps", "forearms", "abs"], reps: [6, 12], restSeconds: 150, stepKg: 2.5 },
  { slug: "single-leg-rdl", name: "Single-leg Romanian deadlift", pattern: "hinge", equipment: "bodyweight", primary: ["hamstrings", "glutes"], secondary: ["erectors"], stabilisers: ["glute-med", "calves", "obliques"], reps: [8, 15], restSeconds: 90, stepKg: 2, perSide: true },

  // Hip bridge
  { slug: "hip-thrust", name: "Hip thrust", pattern: "hip-bridge", equipment: "gym", primary: ["glutes"], secondary: ["hamstrings", "quads"], stabilisers: ["abs", "erectors"], reps: [8, 15], restSeconds: 120, stepKg: 5 },
  { slug: "single-leg-hip-thrust", name: "Single-leg hip thrust", pattern: "hip-bridge", equipment: "bodyweight", primary: ["glutes"], secondary: ["hamstrings"], stabilisers: ["glute-med", "obliques"], reps: [8, 20], restSeconds: 90, stepKg: null, perSide: true },

  // Knee flexion
  { slug: "seated-leg-curl", name: "Seated leg curl", pattern: "knee-flexion", equipment: "gym", primary: ["hamstrings"], secondary: ["calves"], stabilisers: ["abs"], reps: [8, 15], restSeconds: 90, stepKg: 2.5 },
  { slug: "sliding-leg-curl", name: "Sliding leg curl", pattern: "knee-flexion", equipment: "bodyweight", primary: ["hamstrings"], secondary: ["glutes"], stabilisers: ["abs", "erectors"], reps: [6, 15], restSeconds: 90, stepKg: null },

  // Horizontal press
  { slug: "dumbbell-bench-press", name: "Dumbbell bench press", pattern: "horizontal-press", equipment: "gym", primary: ["chest"], secondary: ["triceps", "front-delts"], stabilisers: ["rotator-cuff", "serratus"], reps: [6, 12], restSeconds: 120, stepKg: 2 },
  { slug: "floor-press", name: "Dumbbell floor press", pattern: "horizontal-press", equipment: "dumbbells", primary: ["chest"], secondary: ["triceps", "front-delts"], stabilisers: ["rotator-cuff"], reps: [8, 15], restSeconds: 120, stepKg: 2 },
  { slug: "push-up", name: "Push-up", pattern: "horizontal-press", equipment: "bodyweight", primary: ["chest"], secondary: ["triceps", "front-delts"], stabilisers: ["serratus", "abs", "glutes"], reps: [6, 20], restSeconds: 90, stepKg: null },
  { slug: "incline-dumbbell-press", name: "Incline dumbbell press", pattern: "horizontal-press", equipment: "gym", primary: ["chest"], secondary: ["front-delts", "triceps"], stabilisers: ["rotator-cuff", "serratus"], reps: [8, 12], restSeconds: 120, stepKg: 2 },
  { slug: "feet-raised-push-up", name: "Feet-raised push-up", pattern: "horizontal-press", equipment: "bodyweight", primary: ["chest"], secondary: ["front-delts", "triceps"], stabilisers: ["serratus", "abs"], reps: [6, 20], restSeconds: 90, stepKg: null },

  // Vertical press
  { slug: "dumbbell-shoulder-press", name: "Dumbbell shoulder press", pattern: "vertical-press", equipment: "dumbbells", primary: ["front-delts", "side-delts"], secondary: ["triceps", "upper-traps"], stabilisers: ["rotator-cuff", "serratus", "abs"], reps: [6, 12], restSeconds: 120, stepKg: 2 },
  { slug: "pike-push-up", name: "Pike push-up", pattern: "vertical-press", equipment: "bodyweight", primary: ["front-delts", "side-delts"], secondary: ["triceps", "chest"], stabilisers: ["serratus", "abs"], reps: [5, 15], restSeconds: 90, stepKg: null },

  // Horizontal pull
  { slug: "seated-cable-row", name: "Seated cable row", pattern: "horizontal-pull", equipment: "gym", primary: ["mid-traps", "lats"], secondary: ["rear-delts", "biceps"], stabilisers: ["erectors", "forearms"], reps: [8, 12], restSeconds: 120, stepKg: 2.5 },
  { slug: "one-arm-row", name: "One-arm dumbbell row", pattern: "horizontal-pull", equipment: "dumbbells", primary: ["lats", "mid-traps"], secondary: ["rear-delts", "biceps"], stabilisers: ["obliques", "forearms"], reps: [8, 15], restSeconds: 90, stepKg: 2, perSide: true },
  { slug: "table-row", name: "Inverted row under a table or bar", pattern: "horizontal-pull", equipment: "bodyweight", primary: ["mid-traps", "lats"], secondary: ["rear-delts", "biceps"], stabilisers: ["abs", "glutes", "forearms"], reps: [5, 15], restSeconds: 90, stepKg: null },
  { slug: "chest-supported-row", name: "Chest-supported row", pattern: "horizontal-pull", equipment: "gym", primary: ["mid-traps", "lats"], secondary: ["rear-delts", "biceps"], stabilisers: ["forearms"], reps: [8, 12], restSeconds: 120, stepKg: 2 },

  // Vertical pull
  { slug: "lat-pulldown", name: "Lat pulldown", pattern: "vertical-pull", equipment: "gym", primary: ["lats"], secondary: ["biceps", "mid-traps", "rear-delts"], stabilisers: ["abs", "forearms"], reps: [8, 12], restSeconds: 120, stepKg: 2.5 },
  { slug: "assisted-pull-up", name: "Band-assisted pull-up", pattern: "vertical-pull", equipment: "bodyweight", primary: ["lats"], secondary: ["biceps", "mid-traps", "rear-delts"], stabilisers: ["abs", "forearms"], reps: [3, 12], restSeconds: 120, stepKg: null },

  // Shoulder raise
  { slug: "lateral-raise", name: "Lateral raise", pattern: "shoulder-raise", equipment: "dumbbells", primary: ["side-delts"], secondary: ["upper-traps"], stabilisers: ["rotator-cuff", "abs"], reps: [10, 20], restSeconds: 60, stepKg: 1 },
  { slug: "face-pull", name: "Face pull", pattern: "shoulder-raise", equipment: "gym", primary: ["rear-delts"], secondary: ["mid-traps"], stabilisers: ["rotator-cuff", "abs"], reps: [12, 20], restSeconds: 60, stepKg: 2.5 },
  { slug: "reverse-fly", name: "Reverse fly", pattern: "shoulder-raise", equipment: "dumbbells", primary: ["rear-delts"], secondary: ["mid-traps"], stabilisers: ["erectors", "rotator-cuff"], reps: [12, 20], restSeconds: 60, stepKg: 1 },
  { slug: "prone-y-raise", name: "Face-down Y raise", pattern: "shoulder-raise", equipment: "bodyweight", primary: ["rear-delts"], secondary: ["mid-traps"], stabilisers: ["rotator-cuff", "erectors"], reps: [10, 20], restSeconds: 60, stepKg: null },

  // Arms
  { slug: "dumbbell-curl", name: "Dumbbell curl", pattern: "elbow-flexion", equipment: "dumbbells", primary: ["biceps"], secondary: ["forearms"], stabilisers: ["front-delts", "abs"], reps: [8, 15], restSeconds: 60, stepKg: 1 },
  { slug: "overhead-triceps-extension", name: "Overhead triceps extension", pattern: "elbow-extension", equipment: "dumbbells", primary: ["triceps"], secondary: [], stabilisers: ["rotator-cuff", "abs"], reps: [10, 15], restSeconds: 60, stepKg: 1 },

  // Lower leg
  { slug: "calf-raise", name: "Standing calf raise", pattern: "calf-raise", equipment: "bodyweight", primary: ["calves"], secondary: [], stabilisers: ["tibialis", "glute-med"], reps: [8, 20], restSeconds: 60, stepKg: 2 },

  // Trunk, carry, impact
  { slug: "plank", name: "Plank", pattern: "trunk", equipment: "bodyweight", primary: ["abs"], secondary: ["obliques"], stabilisers: ["serratus", "glutes", "quads"], reps: [20, 60], unit: "seconds", restSeconds: 60, stepKg: null },
  { slug: "dead-bug", name: "Dead bug", pattern: "trunk", equipment: "bodyweight", primary: ["abs"], secondary: ["obliques", "hip-flexors"], stabilisers: ["erectors"], reps: [6, 12], restSeconds: 60, stepKg: null, perSide: true },
  { slug: "farmers-carry", name: "Farmer's carry", pattern: "carry", equipment: "dumbbells", primary: ["forearms", "obliques"], secondary: ["upper-traps", "abs"], stabilisers: ["glute-med", "erectors", "calves"], reps: [20, 40], unit: "metres", restSeconds: 90, stepKg: 2 },
  { slug: "low-hops", name: "Low hops (optional)", pattern: "impact", equipment: "bodyweight", primary: ["calves"], secondary: ["quads"], stabilisers: ["glute-med", "abs", "tibialis"], reps: [10, 20], restSeconds: 60, stepKg: null },
];

export const EXERCISES: Exercise[] = rows.map((row) => ({ unit: "reps", perSide: false, ...row }));

export const EXERCISE_BY_SLUG: Record<string, Exercise> = Object.fromEntries(
  EXERCISES.map((e) => [e.slug, e]),
);

export const PATTERN_LABEL: Record<Exercise["pattern"], string> = {
  squat: "Squat",
  hinge: "Hip hinge",
  "single-leg": "Single leg",
  "hip-bridge": "Hip bridge",
  "knee-flexion": "Knee bend",
  "horizontal-press": "Push, forward",
  "vertical-press": "Push, overhead",
  "horizontal-pull": "Pull, toward you",
  "vertical-pull": "Pull, from above",
  "shoulder-raise": "Shoulder raise",
  "elbow-flexion": "Elbow bend",
  "elbow-extension": "Elbow straighten",
  "calf-raise": "Calf raise",
  trunk: "Trunk",
  carry: "Carry",
  impact: "Impact for bone",
};
