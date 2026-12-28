import type { Phase } from "@/data/phases";
import type { Goal, Profile } from "@/models/profile";
import type { PlannedDay } from "./training";
import { sessionMinutes } from "./training";

export interface Range {
  low: number;
  mid: number;
  high: number;
}

/** Energy above rest, in METs, from the 2024 Adult Compendium (codes 02054 and 17200). */
const NET_MET = { strength: 3.5 - 1, briskWalk: 4.8 - 1 } as const;

/** Resting energy in kcal a day (Mifflin-St Jeor). */
export function restingEnergy(weightKg: number, heightCm: number, age: number, sex: "male" | "female"): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
}

/**
 * Multiplier for ordinary daily life, before planned exercise is added.
 * Measured at about 1.35 in young urban South Indian men with desk jobs (Sinha 2021), below the usual assumption.
 */
export function dailyLifeFactor(steps: number): number {
  if (steps < 5000) return 1.35;
  if (steps < 7500) return 1.4;
  if (steps < 10000) return 1.5;
  return 1.6;
}

export function bmi(weightKg: number, heightCm: number): number {
  return weightKg / (heightCm / 100) ** 2;
}

export type TargetReason =
  | "hold-unknown"
  | "hold-chosen"
  | "gain"
  | "lose"
  | "lose-not-needed"
  | "underweight"
  | "waist-high"
  | "not-suitable";

export interface EnergyPlan {
  resting: Range;
  dailyLife: Range;
  strength: number;
  aerobic: number;
  maintenance: Range;
  target: number;
  change: number;
  reason: TargetReason;
  factor: number;
  sexKnown: boolean;
}

function decide(goal: Goal, goalGiven: boolean, bodyMassIndex: number, waistRatio: number | null, suitable: boolean) {
  if (!suitable) return { change: 0, reason: "not-suitable" as const };
  if (bodyMassIndex < 18.5) return { change: 250, reason: "underweight" as const };
  if (goal === "gain" && waistRatio !== null && waistRatio >= 0.5) return { change: 0, reason: "waist-high" as const };
  if (goal === "gain") return { change: 200, reason: "gain" as const };
  if (goal === "lose") {
    // No deficit without a reason for one: BMI at or above 23, or a waist at or above half of height.
    const reasonToLose = bodyMassIndex >= 23 || (waistRatio !== null && waistRatio >= 0.5);
    return reasonToLose ? { change: -350, reason: "lose" as const } : { change: 0, reason: "lose-not-needed" as const };
  }
  return { change: 0, reason: goalGiven ? ("hold-chosen" as const) : ("hold-unknown" as const) };
}

export function planEnergy(profile: Profile, week: PlannedDay[], phase: Phase): EnergyPlan {
  const { age, heightCm, weightKg, sex, steps, goal, waistCm, pregnant } = profile;
  const w = weightKg.value;
  const h = heightCm.value;

  const female = restingEnergy(w, h, age.value, "female");
  const male = restingEnergy(w, h, age.value, "male");
  const known = sex.value === "male" ? male : sex.value === "female" ? female : null;
  const resting: Range = known
    ? { low: known * 0.9, mid: known, high: known * 1.1 }
    : { low: female, mid: (female + male) / 2, high: male };

  const factor = dailyLifeFactor(steps.value);
  const strengthMinutes = week.reduce((sum, day) => sum + (day.session ? sessionMinutes(day.session) : 0), 0);
  const strength = (NET_MET.strength * w * (strengthMinutes / 60)) / 7;
  const aerobic = (NET_MET.briskWalk * w * (phase.aerobicMinutes / 60)) / 7;
  const exercise = strength + aerobic;

  const scale = (r: number) => r * factor;
  const dailyLife: Range = { low: scale(resting.low), mid: scale(resting.mid), high: scale(resting.high) };
  const maintenance: Range = {
    low: dailyLife.low + exercise,
    mid: dailyLife.mid + exercise,
    high: dailyLife.high + exercise,
  };

  const suitable = age.value >= 18 && !pregnant.value;
  const { change, reason } = decide(
    goal.value,
    goal.origin === "given",
    bmi(w, h),
    waistCm.value === null ? null : waistCm.value / h,
    suitable,
  );

  return {
    resting,
    dailyLife,
    strength,
    aerobic,
    maintenance,
    target: Math.round((maintenance.mid + change) / 50) * 50,
    change,
    reason,
    factor,
    sexKnown: known !== null,
  };
}

export interface MacroPlan {
  protein: Range;
  proteinPerKg: Range;
  proteinPerMeal: number;
  fat: Range;
  carb: Range;
  fibre: Range;
  shares: { protein: number; fat: number; carb: number };
}

/** Daily protein in g per kg: lower edge, working target and upper edge. */
export const PROTEIN_PER_KG: Record<Goal, Range> = {
  balanced: { low: 1.2, mid: 1.6, high: 2.0 },
  gain: { low: 1.4, mid: 1.6, high: 2.2 },
  lose: { low: 1.6, mid: 2.0, high: 2.4 },
};

export function planMacros(profile: Profile, energy: EnergyPlan): MacroPlan {
  const w = profile.weightKg.value;
  const perKg = PROTEIN_PER_KG[energy.reason === "lose" ? "lose" : energy.reason === "gain" ? "gain" : "balanced"];
  const protein: Range = { low: perKg.low * w, mid: perKg.mid * w, high: perKg.high * w };
  const kcal = energy.target;
  const fat: Range = { low: (kcal * 0.2) / 9, mid: (kcal * 0.28) / 9, high: (kcal * 0.35) / 9 };
  const carbMid = (kcal - protein.mid * 4 - fat.mid * 9) / 4;
  const carb: Range = {
    low: Math.max(130, (kcal - protein.high * 4 - fat.high * 9) / 4),
    mid: carbMid,
    high: (kcal - protein.low * 4 - fat.low * 9) / 4,
  };
  return {
    protein,
    proteinPerKg: perKg,
    proteinPerMeal: protein.mid / 4,
    fat,
    carb,
    fibre: { low: 30, mid: (kcal / 1000) * 15, high: 60 },
    shares: {
      protein: (protein.mid * 4) / kcal,
      fat: (fat.mid * 9) / kcal,
      carb: (carbMid * 4) / kcal,
    },
  };
}
