import { FOOD_BY_ID } from "@/data/foods";
import { MEAL_BY_ID, WEEK_MENU } from "@/data/meals";
import { PROTEIN_PARTS, SOURCE_ORDER } from "@/data/protein-parts";
import { NUTRIENT_KEYS, type Item, type Meal, type MealSlot, type Nutrition, type ProteinSource } from "@/models/food";
import type { SavedMeal } from "@/models/log";
import type { Allergen, Profile } from "@/models/profile";

export const SLOTS: MealSlot[] = ["breakfast", "lunch", "snack", "dinner"];

export function emptyNutrition(): Nutrition {
  return Object.fromEntries(NUTRIENT_KEYS.map((k) => [k, 0])) as Nutrition;
}

export function nutritionOf(items: Item[]): Nutrition {
  const total = emptyNutrition();
  for (const [id, grams] of items) {
    const per100 = FOOD_BY_ID[id].per100;
    for (const key of NUTRIENT_KEYS) total[key] += ((per100[key] ?? 0) * grams) / 100;
  }
  return total;
}

export function sumNutrition(parts: Nutrition[]): Nutrition {
  const total = emptyNutrition();
  for (const part of parts) for (const key of NUTRIENT_KEYS) total[key] += part[key];
  return total;
}

export function averageNutrition(parts: Nutrition[]): Nutrition {
  const total = sumNutrition(parts);
  for (const key of NUTRIENT_KEYS) total[key] /= parts.length || 1;
  return total;
}

/** Ingredient swaps for allergies. Chosen to keep the dish recognisable. */
const ALLERGY_SWAPS: Partial<Record<Allergen, Record<string, string>>> = {
  peanut: { peanuts: "chana", "groundnut-oil": "mustard-oil" },
  sesame: { sesame: "flaxseed" },
  treenut: { almonds: "peanuts", walnuts: "flaxseed" },
  gluten: { atta: "jowar", dalia: "rice", rava: "rice", oats: "ragi" },
};

export interface Portion {
  /** Multiplies the added protein serving, to meet the protein target. */
  protein: number;
  /** Multiplies pulses in the dishes. Held low for a sensitive gut. */
  pulse: number;
  /** Multiplies grains and roots, to meet the energy target. */
  grain: number;
  /** Multiplies oil, nuts and fruit when grains alone cannot reach the energy target. */
  rest: number;
}

export interface ComposedMeal {
  meal: Meal;
  slot: MealSlot;
  name: string;
  items: Item[];
  /** The interchangeable protein serving, if the meal has one. */
  part: { source: ProteinSource; label: string; items: Item[] } | null;
  swaps: string[];
  nutrition: Nutrition;
  /** Set when a saved meal has taken this place. */
  saved?: SavedMeal;
}

export const mealHref = ({ meal, saved }: ComposedMeal, day: number) => (saved ? `/nutrition/lab?meal=${encodeURIComponent(saved.id)}` : `/nutrition/meals/${meal.id}?day=${day}`);

export function acceptedSources(profile: Profile): ProteinSource[] {
  const allergies = profile.allergies.value;
  const list: ProteinSource[] = [];
  if (profile.eggs.value && !allergies.includes("egg")) list.push("egg");
  if (profile.dairy.value && !allergies.includes("dairy")) list.push("dairy");
  if (profile.soy.value && !allergies.includes("soy")) list.push("soy");
  if (profile.whey.value && !allergies.includes("dairy")) list.push("whey");
  list.push("pulse");
  return list;
}

function round(value: number, step: number) {
  return Math.max(step, Math.round(value / step) * step);
}

/** Scales one ingredient and rounds it to something a kitchen scale or a hand can manage. */
export function scaleItem([id, grams]: Item, portion: Portion): Item {
  const food = FOOD_BY_ID[id];
  switch (food.group) {
    case "Grains":
    case "Roots":
      return [id, round(grams * portion.grain, 5)];
    case "Pulses":
      return [id, round(grams * portion.pulse, 5)];
    case "Oils":
      return [id, round(grams * portion.rest, 1)];
    case "Nuts and seeds":
      return [id, round(grams * portion.rest, 1)];
    case "Fruit":
      return id === "lemon" ? [id, grams] : [id, round(grams * portion.rest, 10)];
    default:
      return [id, grams];
  }
}

/** Whole eggs stay as planned; whites move in whole eggs, everything else in 5 g steps. */
function scalePart([id, grams]: Item, portion: Portion): Item {
  if (id === "egg" || id === "whey") return [id, grams];
  if (id === "egg-white") return [id, round(grams * portion.protein, 33)];
  if (id === "milk" || id === "curd") return [id, round(grams * portion.protein, 10)];
  return [id, round(grams * portion.protein, 5)];
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six"];

/** The protein serving in words: "two whole eggs and two egg whites", "65 g of paneer". */
export function describePart(items: Item[]): string {
  return items
    .map(([id, grams]) => {
      const food = FOOD_BY_ID[id];
      if (id === "egg") {
        const n = Math.round(grams / 50);
        return `${WORDS[n] ?? n} whole egg${n === 1 ? "" : "s"}`;
      }
      if (id === "egg-white") {
        const n = Math.round(grams / 33);
        return `${WORDS[n] ?? n} egg white${n === 1 ? "" : "s"}`;
      }
      if (id === "whey") return "one scoop of whey, about 25 g, in water";
      if (id === "milk") return `${grams} ml of milk`;
      if (id === "soy-chunks") return `${grams} g of soy chunks, weighed dry`;
      if (id === "chana") return `${grams} g of roasted chana`;
      return `${grams} g of ${food.name.toLowerCase().replace(", firm", "").replace(" (dahi)", "")}`;
    })
    .join(" and ");
}

function applySwaps(items: Item[], allergies: Allergen[]): { items: Item[]; notes: string[] } {
  const notes: string[] = [];
  let next = items;
  for (const allergen of allergies) {
    const map = ALLERGY_SWAPS[allergen];
    if (!map) continue;
    next = next.map(([id, grams]): Item => {
      const to = map[id];
      // A swap may not introduce another allergen the person has.
      if (!to || FOOD_BY_ID[to].tags.some((t) => allergies.includes(t))) return [id, grams];
      notes.push(`${FOOD_BY_ID[to].name} replaces ${FOOD_BY_ID[id].name.toLowerCase()}`);
      return [to, grams];
    });
  }
  // Drop anything still unsafe after swapping.
  const safe = next.filter(([id]) => !FOOD_BY_ID[id].tags.some((t) => allergies.includes(t)));
  for (const [id] of next) {
    if (!safe.some(([s]) => s === id)) notes.push(`${FOOD_BY_ID[id].name} left out`);
  }
  return { items: merge(safe), notes: [...new Set(notes)] };
}

function merge(items: Item[]): Item[] {
  const map = new Map<string, number>();
  for (const [id, grams] of items) map.set(id, (map.get(id) ?? 0) + grams);
  return [...map];
}

/** Reflux or gut symptoms: the plan keeps pulses and whole-grain flour smaller, so fibre builds up slowly. */
export function hasGentleGut(profile: Profile): boolean {
  return profile.reflux.value || profile.gutSymptoms.value;
}

/** One bhakri or chapati and some rice, instead of flatbread alone. */
function halfRice(items: Item[]): Item[] {
  let rice = 0;
  const rest = items.map(([id, grams]): Item => {
    if (!["atta", "jowar", "bajra"].includes(id)) return [id, grams];
    const kept = round(grams / 2, 5);
    rice += grams - kept;
    return [id, kept];
  });
  return rice ? merge([...rest, ["rice", rice]]) : items;
}

export function composeMeal(mealId: string, dayIndex: number, profile: Profile, portion: Portion): ComposedMeal {
  const meal = MEAL_BY_ID[mealId];
  const accepted = acceptedSources(profile);
  let raw = meal.items.map((i) => scaleItem(i, portion));
  if (hasGentleGut(profile) && (meal.slot === "lunch" || meal.slot === "dinner")) raw = halfRice(raw);
  const base = applySwaps(raw, profile.allergies.value);

  let part: ComposedMeal["part"] = null;
  let name = meal.name;
  // A scoop of whey goes with the snack on days that would otherwise have no protein serving.
  const kind = meal.part === "none" && meal.slot === "snack" && accepted.includes("whey") ? "small" : meal.part;
  if (kind !== "none") {
    const source = SOURCE_ORDER[meal.slot][dayIndex].find((s) => accepted.includes(s)) ?? "pulse";
    const wanted = PROTEIN_PARTS[kind][source].map((i) => scalePart(i, portion));
    const safe = applySwaps(wanted, profile.allergies.value);
    part = { source, label: describePart(safe.items), items: safe.items };
    name = meal.nameBySource?.[source] ?? meal.name;
    base.notes.push(...safe.notes);
  }

  const all = merge([...base.items, ...(part?.items ?? [])]);
  return { meal, slot: meal.slot, name, items: base.items, part, swaps: base.notes, nutrition: nutritionOf(all) };
}

export interface DayMenu {
  meals: ComposedMeal[];
  nutrition: Nutrition;
}

export function buildMenu(profile: Profile, portion: Portion): DayMenu[] {
  return WEEK_MENU.map((day, index) => {
    const meals = SLOTS.map((slot) => composeMeal(day[slot], index, profile, portion));
    return { meals, nutrition: sumNutrition(meals.map((m) => m.nutrition)) };
  });
}

/** Everything the week needs, in grams of raw food. */
export function weekShopping(menu: DayMenu[]): Map<string, number> {
  const list = new Map<string, number>();
  for (const day of menu) {
    for (const meal of day.meals) {
      for (const [id, grams] of [...meal.items, ...(meal.part?.items ?? [])]) {
        list.set(id, (list.get(id) ?? 0) + grams);
      }
    }
  }
  return list;
}

/** Grams of a food that bring a given amount of protein. */
export function gramsForProtein(foodId: string, protein: number): number {
  const per100 = FOOD_BY_ID[foodId].per100.protein ?? 0;
  return per100 > 0 ? (protein / per100) * 100 : 0;
}
