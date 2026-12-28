import { EGG_PRICE, PRICES } from "@/data/prices";
import { FOOD_BY_ID } from "@/data/foods";

/** Rupees for a raw amount, or null when nobody has given a price. The person's own price always wins. */
export function costOf(foodId: string, grams: number, own: Record<string, number>): number | null {
  if (own[foodId] !== undefined) return (own[foodId] * grams) / 1000;
  if (foodId === "egg") return (grams / 50) * EGG_PRICE;
  if (foodId === "egg-white") return (grams / 33) * EGG_PRICE;
  const price = PRICES[foodId];
  return price ? (price.perKg * grams) / 1000 : null;
}

export function costPer20gProtein(foodId: string, own: Record<string, number>): number | null {
  const protein = FOOD_BY_ID[foodId].per100.protein;
  return protein ? costOf(foodId, (20 / protein) * 100, own) : null;
}

export function costOfList(list: Map<string, number>, own: Record<string, number>) {
  let known = 0;
  const unpriced: string[] = [];
  for (const [id, grams] of list) {
    const cost = costOf(id, grams, own);
    if (cost === null) unpriced.push(id);
    else known += cost;
  }
  return { known, unpriced };
}
