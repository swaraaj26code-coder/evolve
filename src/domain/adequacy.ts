import type { Nutrition, NutrientKey } from "@/models/food";
import type { Allowance } from "@/models/research";
import type { Sex } from "@/models/profile";

/** Indian allowance keys mapped to the nutrients held for each food. */
export const ALLOWANCE_KEY: Record<string, NutrientKey> = {
  vitaminA: "vitA", vitaminC: "vitC", vitaminD: "vitD", vitaminE: "vitE", vitaminK: "vitK", thiamine: "b1", riboflavin: "b2", niacin: "b3", vitaminB6: "b6", folate: "folate", vitaminB12: "b12",
  calcium: "ca", iron: "fe", zinc: "zn", magnesium: "mg", potassium: "k", phosphorus: "p", selenium: "se", choline: "choline", ala: "ala",
};

export type Adequacy = "meets" | "between" | "below";
export interface AdequacyRow { key: string; name: string; amount: number; unit: string; ear: number | null; rda: number; level: Adequacy; note: string | null }

/** Compares the week's average with Indian allowances. Between the average need and the allowance is usually enough for one person, but not surely. */
export function adequacy(average: Nutrition, allowances: Allowance[], sex: Sex | null): AdequacyRow[] {
  return allowances.flatMap((a) => {
    const nutrient = ALLOWANCE_KEY[a.key];
    const limits = sex === "female" ? a.women : a.men;
    if (!nutrient || limits.rda === null) return [];
    // Foods hold vitamin D in µg; the allowance is in IU (40 IU = 1 µg).
    const amount = average[nutrient] * (a.key === "vitaminD" ? 40 : 1);
    const level: Adequacy = amount >= limits.rda * 0.995 ? "meets" : limits.ear !== null && amount >= limits.ear ? "between" : "below";
    return [{ key: a.key, name: a.nutrient, amount, unit: a.unit, ear: limits.ear, rda: limits.rda, level, note: a.note }];
  });
}
