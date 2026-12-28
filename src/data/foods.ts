import type { Food, FoodGroup, NutrientKey, Nutrition } from "@/models/food";
import type { Allergen } from "@/models/profile";
import raw from "./foods.json";

const keys = raw.keys as NutrientKey[];

export const FOODS: Food[] = raw.foods.map((f) => {
  const per100: Partial<Nutrition> = {};
  keys.forEach((key, i) => {
    const value = f.n[i];
    if (value !== null) per100[key] = value;
  });
  return {
    id: f.id,
    name: f.name,
    mr: f.mr,
    group: f.group as FoodGroup,
    tags: f.tags as Allergen[],
    source: f.source,
    yield: f.yield,
    piece: f.piece,
    per100,
  };
});

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));
