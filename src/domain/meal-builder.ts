import { FOOD_BY_ID } from "@/data/foods";
import { MEALS } from "@/data/meals";
import { NUTRIENT_KEYS, type Food, type Item, type Nutrition, type NutrientKey } from "@/models/food";
import type { BuildItem, CookMethod, EvolveState, SavedMeal } from "@/models/log";
import { averageNutrition, emptyNutrition, nutritionOf, sumNutrition, SLOTS, type ComposedMeal } from "./food";
import type { Plan } from "./plan";
import { weekOf } from "./time";

export const METHOD_LABEL: Record<CookMethod, string> = {
  raw: "Raw or as sold", boiled: "Boiled", steamed: "Steamed", pressure: "Pressure-cooked", roasted: "Roasted", sauteed: "Sautéed", fried: "Fried",
};

const NO_COOKING = new Set(["Fruit", "Oils"]);
const AS_SOLD = new Set(["milk", "curd", "paneer", "whey", "salt", "jaggery", "tofu", "dates"]);

/** What the table values describe. Eggs are the one food listed boiled. */
export const tableState = (food: Food): "boiled" | "raw" | "as sold" => (food.group === "Eggs" ? "boiled" : AS_SOLD.has(food.id) || food.group === "Oils" ? "as sold" : "raw");

export function methodsFor(food: Food): CookMethod[] {
  if (NO_COOKING.has(food.group) || ["whey", "salt", "jaggery"].includes(food.id)) return ["raw"];
  if (food.group === "Eggs") return ["boiled", "steamed", "sauteed", "fried"];
  if (food.group === "Pulses" && food.id !== "tofu") return ["pressure", "boiled", "roasted", "sauteed", "fried"];
  if (food.group === "Dairy") return ["raw", "sauteed", "fried"];
  if (food.group === "Grains") return ["boiled", "steamed", "pressure", "roasted", "sauteed", "fried"];
  return ["raw", "boiled", "steamed", "pressure", "roasted", "sauteed", "fried"];
}

/** Yields were set for boiling, steaming and pressure cooking. Dry heat drives water out instead, so they do not apply. */
const WET: CookMethod[] = ["boiled", "steamed", "pressure"];
/** Flour's yield stands for bread off the griddle, and vegetables lose water in every method. */
export function canWeighCooked(food: Food, method: CookMethod): boolean {
  if (method === "raw") return false;
  if (food.yield === 1) return food.group === "Eggs";
  if (/flour/i.test(food.name)) return method === "roasted";
  if (food.group === "Pulses" || food.group === "Grains") return WET.includes(method);
  return WET.includes(method) || method === "sauteed";
}

export interface BuiltItem extends BuildItem {
  record: Food;
  /** Weight the food table applies to. */
  tableGrams: number;
  /** Set when a cooked weight was turned back into a raw one. */
  conversion: string | null;
  nutrition: Nutrition;
}

export interface BuiltMeal {
  items: BuiltItem[];
  nutrition: Nutrition;
  /** Foods with no value for a nutrient. Its total is then a minimum, not zero. */
  gaps: Partial<Record<NutrientKey, string[]>>;
  /** Vitamin C left after cooking, from the range reported for vegetables (claim f-cooking-losses). Null when nothing is cooked. */
  vitaminC: { low: number; high: number } | null;
}

/** Share of vitamin C lost in cooking, lowest and highest reported (razzak-2023). */
export const VITAMIN_C_LOSS = { low: 0.1, high: 0.71 } as const;

export function build(items: BuildItem[]): BuiltMeal {
  const built = items.filter((i) => FOOD_BY_ID[i.food]).map((item): BuiltItem => {
    const record = FOOD_BY_ID[item.food], converts = item.basis === "cooked" && canWeighCooked(record, item.method) && record.yield !== 1;
    const tableGrams = converts ? item.grams / record.yield : item.grams;
    return { ...item, record, tableGrams, nutrition: nutritionOf([[item.food, tableGrams]]), conversion: converts ? `${item.grams} g cooked ÷ ${record.yield} = ${Math.round(tableGrams)} g raw` : null };
  });
  const gaps: BuiltMeal["gaps"] = {};
  for (const { record } of built) for (const key of NUTRIENT_KEYS) if (record.per100[key] === undefined) (gaps[key] ??= []).push(record.name);
  const heated = built.filter((i) => i.method !== "raw").reduce((n, i) => n + i.nutrition.vitC, 0), all = built.reduce((n, i) => n + i.nutrition.vitC, 0);
  return {
    items: built, gaps, nutrition: built.length ? sumNutrition(built.map((i) => i.nutrition)) : emptyNutrition(),
    vitaminC: heated > 0 ? { low: all - heated * VITAMIN_C_LOSS.high, high: all - heated * VITAMIN_C_LOSS.low } : null,
  };
}

/** Raw weights, for shopping and for the week's totals. */
export const rawItems = (meal: SavedMeal): Item[] => build(meal.items).items.map((i) => [i.food, i.tableGrams]);

/** A sensible first entry for a food just added. */
export function firstItem(food: Food): BuildItem {
  const grams = food.piece ?? { Pulses: 40, Grains: 60, Oils: 5, "Nuts and seeds": 15, Flavourings: 5, Dairy: 100, Fruit: 100, Roots: 100, "Leafy vegetables": 80, Vegetables: 80, Eggs: 50 }[food.group];
  return { food: food.id, grams: food.id === "salt" ? 1 : food.id === "whey" ? 25 : food.id === "lemon" ? 10 : grams, basis: food.group === "Eggs" ? "cooked" : "raw", method: /flour/i.test(food.name) ? "roasted" : methodsFor(food)[0] };
}

/** Vegetables the menu serves uncooked, as salad or garnish. The rest start as boiled, and the person can change it. */
const SALAD = new Set(["cucumber", "onion", "tomato", "carrot", "coriander"]);
const COOKED_GROUPS = new Set(["Leafy vegetables", "Vegetables", "Roots"]);

/** Turns a planned dish into something that can be edited in the lab. */
export function fromMenu(meal: ComposedMeal): BuildItem[] {
  return [...meal.items, ...(meal.part?.items ?? [])].map(([id, grams]) => {
    const food = FOOD_BY_ID[id], first = firstItem(food);
    return { ...first, grams, method: COOKED_GROUPS.has(food.group) && !SALAD.has(id) ? "boiled" : first.method };
  });
}

/** Puts saved meals into this week's menu, so every page that reads the plan sees them. */
export function withSavedMeals(plan: Plan, state: Pick<EvolveState, "mealPlan" | "meals">, today: string): Plan {
  if (Object.keys(state.mealPlan).length === 0) return plan;
  const dates = weekOf(today);
  let changed = false;
  const menu = plan.menu.map((day, i) => {
    const meals = day.meals.map((meal, k): ComposedMeal => {
      const saved = state.meals.find((m) => m.id === state.mealPlan[`${dates[i]}:${SLOTS[k]}`]);
      if (!saved) return meal;
      changed = true;
      return { meal: MEALS.find((m) => m.slot === SLOTS[k])!, slot: SLOTS[k], name: saved.name, items: rawItems(saved), part: null, swaps: [], nutrition: build(saved.items).nutrition, saved };
    });
    return { meals, nutrition: sumNutrition(meals.map((m) => m.nutrition)) };
  });
  return changed ? { ...plan, menu, average: averageNutrition(menu.map((d) => d.nutrition)) } : plan;
}

/** Everything recorded as eaten on one day of this week: ticked planned meals plus other entries. */
export function eatenOn(state: EvolveState, plan: Plan, date: string, weekday: number): { nutrition: Nutrition; count: number } {
  const done = state.days[date]?.done ?? [];
  const parts = [...plan.menu[weekday].meals.filter((m) => done.includes(m.slot)).map((m) => m.nutrition), ...state.intake.filter((e) => e.date === date).map((e) => build(e.items).nutrition)];
  return { nutrition: parts.length ? sumNutrition(parts) : emptyNutrition(), count: parts.length };
}
