import type { Profile } from "@/models/profile";
import type { Phase } from "@/data/phases";
import { planEnergy, planMacros, type EnergyPlan, type MacroPlan } from "./energy";
import { averageNutrition, buildMenu, hasGentleGut, type DayMenu, type Portion } from "./food";
import type { Nutrition } from "@/models/food";
import { FOOD_BY_ID } from "@/data/foods";
import { phaseForWeek, planWeek, type PlannedDay } from "./training";

export interface Plan {
  phase: Phase;
  week: PlannedDay[];
  energy: EnergyPlan;
  macros: MacroPlan;
  portion: Portion;
  menu: DayMenu[];
  average: Nutrition;
}

const GENTLE_PULSE = 0.6;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Finds the portion multipliers. The protein serving, and pulses with it, move first to meet protein;
 * grains then move to meet energy; oil, nuts and fruit move only if grains reach their limit.
 * Vegetables never shrink.
 */
export function fitPortions(profile: Profile, proteinTarget: number, energyTarget: number): Portion {
  // Reflux or a sensitive gut: smaller pulse portions, so fibre stays nearer the Indian guideline than the full menu.
  const gentleGut = hasGentleGut(profile);
  let portion: Portion = { protein: 1, pulse: gentleGut ? GENTLE_PULSE : 1, grain: 1, rest: 1 };
  for (let pass = 0; pass < 6; pass++) {
    const menu = buildMenu(profile, portion);
    const average = averageNutrition(menu.map((d) => d.nutrition));
    const share = { protein: 0, grain: 0, rest: 0 };
    for (const day of menu) {
      for (const meal of day.meals) {
        for (const [id, grams] of meal.items) {
          const { group, per100 } = FOOD_BY_ID[id];
          if (group === "Pulses" && !gentleGut) share.protein += ((per100.protein ?? 0) * grams) / 700;
          if (group === "Grains" || group === "Roots") share.grain += ((per100.kcal ?? 0) * grams) / 700;
          if (group === "Oils" || group === "Nuts and seeds" || group === "Fruit") share.rest += ((per100.kcal ?? 0) * grams) / 700;
        }
        for (const [id, grams] of meal.part?.items ?? []) {
          if (id !== "egg" && id !== "whey") share.protein += ((FOOD_BY_ID[id].per100.protein ?? 0) * grams) / 700;
        }
      }
    }
    const protein = clamp(portion.protein * (1 + (proteinTarget - average.protein) / Math.max(share.protein, 1)), 0.7, 1.45);
    const energyGap = energyTarget - average.kcal;
    const grain = clamp(portion.grain * (1 + energyGap / Math.max(share.grain, 1)), 0.55, 1.5);
    const atLimit = grain === 0.55 || grain === 1.5;
    const rest = atLimit ? clamp(portion.rest * (1 + energyGap / Math.max(share.rest, 1)), 0.6, 1.4) : portion.rest;
    portion = { protein, pulse: gentleGut ? GENTLE_PULSE : protein, grain, rest };
  }
  return portion;
}

export function buildPlan(profile: Profile, week: number): Plan {
  const phase = phaseForWeek(week, profile.experience.value);
  const days = planWeek(profile, phase);
  const energy = planEnergy(profile, days, phase);
  const macros = planMacros(profile, energy);
  const portion = fitPortions(profile, macros.protein.mid, energy.target);
  const menu = buildMenu(profile, portion);
  return {
    phase,
    week: days,
    energy,
    macros,
    portion,
    menu,
    average: averageNutrition(menu.map((d) => d.nutrition)),
  };
}
