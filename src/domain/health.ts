import type { BloodPressureReading, DayLog, WaistReading } from "@/models/log";
import type { Sex } from "@/models/profile";

export interface PressureClass {
  label: string;
  level: "usual" | "raised" | "high" | "severe";
}

/** European Society of Cardiology 2024, office readings in mmHg. */
export function classifyEsc(systolic: number, diastolic: number): PressureClass {
  if (systolic >= 180 || diastolic >= 110) return { label: "Very high", level: "severe" };
  if (systolic >= 140 || diastolic >= 90) return { label: "Hypertension range", level: "high" };
  if (systolic >= 120 || diastolic >= 70) return { label: "Elevated", level: "raised" };
  return { label: "Not elevated", level: "usual" };
}

/** American Heart Association and American College of Cardiology 2025, in mmHg. */
export function classifyAha(systolic: number, diastolic: number): PressureClass {
  if (systolic > 180 || diastolic > 120) return { label: "Severe", level: "severe" };
  if (systolic >= 140 || diastolic >= 90) return { label: "Stage 2", level: "high" };
  if (systolic >= 130 || diastolic >= 80) return { label: "Stage 1", level: "high" };
  if (systolic >= 120) return { label: "Elevated", level: "raised" };
  return { label: "Normal", level: "usual" };
}

export function averagePressure(readings: BloodPressureReading[]): { systolic: number; diastolic: number } | null {
  if (readings.length === 0) return null;
  const mean = (pick: (r: BloodPressureReading) => number) =>
    Math.round(readings.reduce((sum, r) => sum + pick(r), 0) / readings.length);
  return { systolic: mean((r) => r.systolic), diastolic: mean((r) => r.diastolic) };
}

export type WaistBand = "below" | "watch" | "act";

/** Asian Indian waist cut-offs, in cm. */
export const WAIST_CUTS: Record<Sex, { watch: number; act: number }> = {
  male: { watch: 78, act: 90 },
  female: { watch: 72, act: 80 },
};

export function classifyWaist(cm: number, sex: Sex): WaistBand {
  const cut = WAIST_CUTS[sex];
  if (cm >= cut.act) return "act";
  if (cm >= cut.watch) return "watch";
  return "below";
}

export function bmiBand(value: number): { label: string; note: string } {
  if (value < 18.5) return { label: "Underweight", note: "Below 18.5 on every scale." };
  if (value < 23) return { label: "Within range", note: "18.5 to 22.9 on the Asian Indian scale." };
  if (value < 25) return { label: "Slightly above the Asian Indian range", note: "23.0 to 24.9. The same value is within range on the global scale." };
  return { label: "Above range", note: "25 or more on the Asian Indian scale." };
}

export interface Trend {
  /** Average of the last seven days that have a value. */
  recent: number | null;
  /** Average of the seven days before that. */
  earlier: number | null;
  /** Change per week, when both weeks have at least three values. */
  perWeek: number | null;
  count: number;
}

/** Compares two weekly averages, so one odd morning does not move the plan. */
export function weeklyTrend(days: Record<string, DayLog>, today: string, key: "weightKg" | "restingHr" | "sleepHours", dates: string[]): Trend {
  const values = (from: number, to: number) =>
    dates
      .slice(from, to)
      .map((d) => days[d]?.[key])
      .filter((v): v is number => v !== undefined);
  const recent = values(0, 7);
  const earlier = values(7, 14);
  const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
  const a = mean(recent);
  const b = mean(earlier);
  return {
    recent: a,
    earlier: b,
    perWeek: a !== null && b !== null && recent.length >= 3 && earlier.length >= 3 ? a - b : null,
    count: recent.length,
  };
}

export function latestWaist(readings: WaistReading[]): WaistReading | null {
  return readings.length ? readings.reduce((a, b) => (a.date >= b.date ? a : b)) : null;
}
