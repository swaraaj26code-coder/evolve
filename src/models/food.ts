import type { Allergen } from "./profile";

/** Nutrients held for every food, per 100 g. Units are in NUTRIENT_UNIT. */
export const NUTRIENT_KEYS = [
  "kcal", "protein", "fat", "sat", "mufa", "pufa", "la", "ala", "dha", "carb", "fibre",
  "ca", "fe", "zn", "mg", "k", "na", "p", "se",
  "vitA", "vitC", "vitD", "vitE", "vitK", "b1", "b2", "b3", "b6", "folate", "b12", "choline",
  "chol", "phytate", "oxalate", "lys", "leu",
] as const;

export type NutrientKey = (typeof NUTRIENT_KEYS)[number];
export type Nutrition = Record<NutrientKey, number>;

export const NUTRIENT_UNIT: Record<NutrientKey, string> = {
  kcal: "kcal", protein: "g", fat: "g", sat: "g", mufa: "g", pufa: "g", la: "g", ala: "g", dha: "mg", carb: "g", fibre: "g",
  ca: "mg", fe: "mg", zn: "mg", mg: "mg", k: "mg", na: "mg", p: "mg", se: "µg",
  vitA: "µg", vitC: "mg", vitD: "µg", vitE: "mg", vitK: "µg", b1: "mg", b2: "mg", b3: "mg", b6: "mg", folate: "µg", b12: "µg", choline: "mg",
  chol: "mg", phytate: "mg", oxalate: "mg", lys: "mg", leu: "mg",
};

export type FoodGroup =
  | "Eggs" | "Pulses" | "Dairy" | "Grains" | "Roots" | "Leafy vegetables"
  | "Vegetables" | "Fruit" | "Nuts and seeds" | "Oils" | "Flavourings";

export interface Food {
  id: string;
  name: string;
  /** Marathi name, for the market. */
  mr: string;
  group: FoodGroup;
  tags: Allergen[];
  /** Table and record the values come from. */
  source: string;
  /** Cooked weight for each gram of raw weight (kitchen estimate). */
  yield: number;
  /** Edible weight of one piece in grams, where it is sold by the piece. */
  piece: number | null;
  per100: Partial<Nutrition>;
}

export type MealSlot = "breakfast" | "lunch" | "snack" | "dinner";
export type Item = [foodId: string, grams: number];

/** How much protein the added part of a meal should bring. */
export type ProteinPart = "none" | "small" | "large" | "breakfast" | "core";
export type ProteinSource = "egg" | "dairy" | "soy" | "whey" | "pulse";

export interface Meal {
  id: string;
  slot: MealSlot;
  name: string;
  /** Used when the protein part changes what the dish is called. */
  nameBySource?: Partial<Record<ProteinSource, string>>;
  items: Item[];
  part: ProteinPart;
  minutes: number;
  steps: string[];
  ahead?: string;
  why: string;
  /** Ids of food interactions at work in this meal. */
  interactions: string[];
}
