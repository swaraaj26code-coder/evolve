import type { MuscleId } from "@/models/training";

export type MetricGroup = "body" | "fitness" | "daily" | "lab";

export interface Metric {
  id: string;
  label: string;
  unit: string;
  group: MetricGroup;
  /** Entries outside this are treated as typing mistakes. They are not healthy limits. */
  min: number;
  max: number;
  step: number;
  methods: readonly string[];
  /** How to take it, or what it can and cannot tell. */
  note: string;
  /** Muscle groups whose size this tape measurement follows. */
  muscles?: readonly MuscleId[];
}

const TAPE = ["Tape measure"] as const, LAB = ["Laboratory report"] as const;

export const METRICS = [
  { id: "chest", label: "Chest", unit: "cm", group: "body", min: 50, max: 180, step: 0.5, methods: TAPE, note: "Tape level at the nipples, after a normal breath out.", muscles: ["chest", "lats"] },
  { id: "upper-arm", label: "Upper arm", unit: "cm", group: "body", min: 15, max: 70, step: 0.5, methods: TAPE, note: "Relaxed arm, halfway between shoulder and elbow. Same arm each time.", muscles: ["biceps", "triceps"] },
  { id: "thigh", label: "Thigh", unit: "cm", group: "body", min: 25, max: 110, step: 0.5, methods: TAPE, note: "Halfway between hip crease and knee, standing.", muscles: ["quads", "hamstrings", "adductors"] },
  { id: "calf", label: "Calf", unit: "cm", group: "body", min: 18, max: 70, step: 0.5, methods: TAPE, note: "Widest point, standing.", muscles: ["calves"] },
  { id: "hips", label: "Hips", unit: "cm", group: "body", min: 50, max: 200, step: 0.5, methods: TAPE, note: "Widest point of the buttocks.", muscles: ["glutes"] },
  { id: "body-fat", label: "Body fat", unit: "%", group: "body", min: 3, max: 70, step: 0.1, methods: ["DXA scan", "Skinfold callipers", "Smart scale"], note: "Methods disagree by several points. Compare only readings taken the same way." },
  { id: "lean-mass", label: "Lean mass", unit: "kg", group: "body", min: 15, max: 150, step: 0.1, methods: ["DXA scan", "Smart scale"], note: "Includes water and organs, so it is not the same as muscle." },
  { id: "vo2max", label: "Cardio fitness (VO2max)", unit: "ml/kg/min", group: "fitness", min: 10, max: 95, step: 0.5, methods: ["Watch estimate", "Field test estimate", "Laboratory test"], note: "Anything but a laboratory test is an estimate." },
  { id: "walk-1km", label: "One-kilometre walk", unit: "min", group: "fitness", min: 4, max: 40, step: 0.1, methods: ["Timed on a flat route"], note: "Walk briskly on the same route each time." },
  { id: "water", label: "Water and other drinks", unit: "ml", group: "daily", min: 0, max: 10000, step: 50, methods: ["Counted glasses or bottles"], note: "A record of what you drank. Needs change with heat, work and food." },
  { id: "digestion", label: "Digestive comfort", unit: "of 5", group: "daily", min: 1, max: 5, step: 1, methods: ["How it felt"], note: "1 is very uncomfortable, 5 is no trouble." },
  { id: "fatigue", label: "Fatigue", unit: "of 5", group: "daily", min: 1, max: 5, step: 1, methods: ["How it felt"], note: "1 is fresh, 5 is worn out." },
  { id: "hba1c", label: "HbA1c", unit: "%", group: "lab", min: 3, max: 18, step: 0.1, methods: LAB, note: "Average blood glucose over about three months." },
  { id: "fasting-glucose", label: "Fasting glucose", unit: "mg/dL", group: "lab", min: 30, max: 600, step: 1, methods: LAB, note: "After at least eight hours without food." },
  { id: "ldl", label: "LDL cholesterol", unit: "mg/dL", group: "lab", min: 10, max: 500, step: 1, methods: LAB, note: "Some reports calculate it instead of measuring it." },
  { id: "hdl", label: "HDL cholesterol", unit: "mg/dL", group: "lab", min: 5, max: 200, step: 1, methods: LAB, note: "Read together with the rest of the lipid report." },
  { id: "triglycerides", label: "Triglycerides", unit: "mg/dL", group: "lab", min: 10, max: 3000, step: 1, methods: LAB, note: "Rises after food, so note whether you fasted." },
  { id: "haemoglobin", label: "Haemoglobin", unit: "g/dL", group: "lab", min: 3, max: 25, step: 0.1, methods: LAB, note: "Falls late in iron deficiency, after ferritin." },
  { id: "ferritin", label: "Ferritin", unit: "ng/mL", group: "lab", min: 1, max: 3000, step: 1, methods: LAB, note: "Follows iron stores, and rises with infection or inflammation." },
  { id: "b12", label: "Vitamin B12", unit: "pg/mL", group: "lab", min: 50, max: 5000, step: 1, methods: LAB, note: "Borderline values often need a second test." },
  { id: "vitamin-d", label: "Vitamin D (25-OH)", unit: "ng/mL", group: "lab", min: 2, max: 200, step: 0.5, methods: LAB, note: "Changes with the season and with sun." },
  { id: "creatinine", label: "Creatinine", unit: "mg/dL", group: "lab", min: 0.1, max: 20, step: 0.01, methods: LAB, note: "Higher muscle mass and creatine supplements can raise it. Tell your doctor about both." },
  { id: "tsh", label: "TSH", unit: "mIU/L", group: "lab", min: 0.01, max: 150, step: 0.01, methods: LAB, note: "The usual first thyroid test." },
] as const satisfies readonly Metric[];

export type MetricId = (typeof METRICS)[number]["id"];

export const METRIC_BY_ID = Object.fromEntries(METRICS.map((m) => [m.id, m])) as unknown as Record<MetricId, Metric>;

/** Tape measurements that follow a muscle group. */
export const metricsFor = (muscle: MuscleId): Metric[] => (METRICS as readonly Metric[]).filter((m) => m.muscles?.includes(muscle));
