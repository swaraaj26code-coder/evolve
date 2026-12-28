import type { Item, ProteinPart, ProteinSource } from "@/models/food";

/** Interchangeable protein servings, matched on protein rather than weight. */
export const PROTEIN_PARTS: Record<Exclude<ProteinPart, "none">, Record<ProteinSource, Item[]>> = {
  // About 7 to 9 g of protein
  small: {
    egg: [["egg", 50]],
    dairy: [["curd", 220]],
    soy: [["tofu", 50]],
    whey: [["whey", 25]],
    pulse: [["chana", 35]],
  },
  // About 12 g
  large: {
    egg: [["egg", 100]],
    dairy: [["paneer", 65]],
    soy: [["soy-chunks", 25]],
    whey: [["whey", 25]],
    pulse: [["chana", 45]],
  },
  // About 13 g, with the yolks
  breakfast: {
    egg: [["egg", 100]],
    dairy: [["milk", 250], ["curd", 150]],
    soy: [["tofu", 80]],
    whey: [["whey", 25]],
    pulse: [["peanuts", 30], ["chana", 25]],
  },
  // About 13 to 21 g, the centre of the dish
  core: {
    egg: [["egg", 100]],
    dairy: [["paneer", 110]],
    soy: [["soy-chunks", 40]],
    whey: [["whey", 25]],
    pulse: [["besan", 70]],
  },
};

/**
 * Which source each serving uses, Monday to Sunday, in order of preference.
 * The first source the person eats is taken, so an unanswered question never puts food on the plate.
 */
type Order = ProteinSource[];
const E: Order = ["egg", "dairy", "soy", "pulse"];
const D: Order = ["dairy", "egg", "soy", "pulse"];
const W: Order = ["whey", "dairy", "egg", "soy", "pulse"];
const Y: Order = ["soy", "egg", "dairy", "pulse"];

export const SOURCE_ORDER: Record<"breakfast" | "lunch" | "snack" | "dinner", Order[]> = {
  breakfast: [E, E, E, D, E, D, E],
  lunch: [D, D, D, D, D, D, D],
  snack: [W, W, W, W, W, W, W],
  dinner: [D, D, E, Y, D, Y, D],
};
