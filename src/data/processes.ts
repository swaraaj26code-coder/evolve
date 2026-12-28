/**
 * What the food-science animations show. The steps are the documented mechanism, each with its sources.
 * The actors are only a drawing: how many there are, how big and how fast has no meaning.
 */

export type Place = "chain" | "pieces" | "lumen" | "wall" | "cell" | "blood" | "lymph" | "leave" | "rise" | "vessel" | "fibre" | "store";
export type Shape = "bead" | "drop" | "ring" | "rod" | "gas";

export interface Actor {
  name: string;
  color: string;
  shape: Shape;
  size: number;
  count: number;
  /** Actors with the same group follow the same positions, so one can turn into another. */
  group: string;
  /** Beads joined in one chain. */
  chain?: number;
  /** Where they are at a moment, in steps: 0 is the start, 1 the end of the first step. */
  path: [at: number, place: Place][];
  from?: number;
  to?: number;
}

export interface ProcessStep { title: string; text: string; refs: string[] }

export interface Process {
  id: string;
  name: string;
  setting: "small intestine" | "large intestine" | "muscle";
  steps: ProcessStep[];
  actors: Actor[];
  /** What the drawing leaves out or bends. */
  simplified: string;
  /** Claim with the practical advice, its evidence class and the counter-argument. */
  claim: string;
}

const PROTEIN = "#b5523b", FAT = "#e0b03c", VITAMIN = "#d9742a", IRON = "#8a4b32", READY = "#c8322b", ACID = "#a8b63a", PHYTATE = "#6d6f8f", FIBRE = "#8c6f4a", SUGAR = "#5f8f6a", BACTERIA = "#3f7f86", ENZYME = "#2f6b4d";
const REVIEW = ["kiela-2016"];

export const PROCESSES: Process[] = [
  {
    id: "protein", name: "Protein", setting: "small intestine", claim: "n-protein-quality",
    steps: [
      { title: "Shorter chains arrive", text: "Stomach acid switches on pepsin, which has already cut long proteins into shorter chains.", refs: REVIEW },
      { title: "Enzymes cut them", text: "Enzymes from the pancreas, then others on the gut wall, cut the chains into very short pieces and single amino acids.", refs: REVIEW },
      { title: "The wall takes them in", text: "Carriers in the wall take up single amino acids and pieces two or three long. Cells split most of those pieces too.", refs: REVIEW },
      { title: "Into the blood", text: "Amino acids pass into the blood, which carries them to the liver and on to muscle and other tissue.", refs: REVIEW },
    ],
    actors: [
      { name: "Amino acids", color: PROTEIN, shape: "bead", size: 0.034, count: 30, group: "p", chain: 10, path: [[0, "chain"], [1, "chain"], [1.6, "pieces"], [2, "lumen"], [2.6, "wall"], [3, "cell"], [4, "blood"]] },
      { name: "Enzymes", color: ENZYME, shape: "drop", size: 0.05, count: 5, group: "e", path: [[1, "lumen"], [2, "lumen"]], from: 0.9, to: 2.4 },
    ],
    simplified: "Real chains hold hundreds of amino acids and come apart over hours. The stomach step is only described.",
  },
  {
    id: "fat", name: "Fat and vitamins A, D, E, K", setting: "small intestine", claim: "f-fat-vitamins",
    steps: [
      { title: "Fat carries the vitamins", text: "Vitamins A, D, E and K dissolve in fat, not water, so they travel with the oil, egg yolk or nuts in the meal.", refs: ["kiela-2016", "white-2017"] },
      { title: "Bile makes tiny droplets", text: "Digested fat, bile salts and the vitamins gather into very small droplets called micelles.", refs: REVIEW },
      { title: "The wall takes them in", text: "Droplets give up their load at the wall. Inside the cells the fat is rebuilt and packed with protein.", refs: REVIEW },
      { title: "Into the lymph first", text: "The packages leave through lymph vessels and reach the blood later. Most other nutrients go straight into blood.", refs: REVIEW },
    ],
    actors: [
      { name: "Fat", color: FAT, shape: "drop", size: 0.15, count: 4, group: "big", path: [[0, "lumen"], [2, "lumen"]], to: 1.35 },
      { name: "Fat", color: FAT, shape: "bead", size: 0.042, count: 24, group: "f", path: [[1, "lumen"], [2, "lumen"], [2.6, "wall"], [3, "cell"], [4, "lymph"]], from: 1.2 },
      { name: "Fat-soluble vitamins", color: VITAMIN, shape: "bead", size: 0.032, count: 12, group: "f", path: [[0, "lumen"], [2, "lumen"], [2.6, "wall"], [3, "cell"], [4, "lymph"]] },
      { name: "Bile salts", color: ENZYME, shape: "bead", size: 0.02, count: 26, group: "b", path: [[0, "lumen"], [2, "lumen"], [3, "leave"]], from: 0.9, to: 2.8 },
    ],
    simplified: "Micelles are thousands of times smaller than a cell. Short and medium fats, which go straight into the blood, are left out.",
  },
  {
    id: "iron", name: "Vitamin C and plant iron", setting: "small intestine", claim: "f-vitc-iron",
    steps: [
      { title: "Iron the gut cannot use", text: "Most iron in plant food is in the ferric form, which does not dissolve well and is hard to absorb.", refs: REVIEW },
      { title: "Vitamin C changes it", text: "Vitamin C, and an enzyme on the gut wall, turn it into the ferrous form.", refs: REVIEW },
      { title: "The wall takes it in", text: "A carrier called DMT1 takes ferrous iron into the cells of the upper gut.", refs: REVIEW },
      { title: "Into the blood", text: "Iron leaves the cell through another carrier, ferroportin. The body lets through more when its stores are low.", refs: REVIEW },
    ],
    actors: [
      { name: "Plant iron (ferric)", color: IRON, shape: "bead", size: 0.042, count: 16, group: "i", path: [[0, "lumen"], [4, "leave"]], to: 1.65 },
      { name: "Usable iron (ferrous)", color: READY, shape: "bead", size: 0.042, count: 11, group: "i", path: [[0, "lumen"], [2, "lumen"], [2.6, "wall"], [3, "cell"], [4, "blood"]], from: 1.55 },
      { name: "Plant iron (ferric)", color: IRON, shape: "bead", size: 0.042, count: 5, group: "late", path: [[1.5, "lumen"], [3, "lumen"], [4, "leave"]], from: 1.55 },
      { name: "Vitamin C", color: ACID, shape: "drop", size: 0.05, count: 9, group: "c", path: [[0, "lumen"], [2, "lumen"], [3, "leave"]], from: 0.75, to: 2.7 },
    ],
    simplified: "The share of iron that crosses is drawn, not measured. Real absorption varies widely between meals and people.",
  },
  {
    id: "phytate", name: "Phytate and minerals", setting: "small intestine", claim: "f-phytate",
    steps: [
      { title: "Phytate holds minerals", text: "Whole grains, pulses and nuts store phosphorus as phytate. In the gut it grips iron, zinc and calcium.", refs: ["kiela-2016", "hurrell-2003"] },
      { title: "Kitchen steps loosen some", text: "Soaking, sprouting and fermenting break down part of the phytate before you eat.", refs: ["hemalatha-2007"] },
      { title: "Free minerals cross", text: "Minerals that are no longer held can be taken in by the wall.", refs: ["hurrell-2003"] },
      { title: "Held minerals pass on", text: "The rest stays bound and moves on to the large intestine.", refs: ["kiela-2016"] },
    ],
    actors: [
      { name: "Phytate", color: PHYTATE, shape: "ring", size: 0.095, count: 8, group: "h", path: [[0, "lumen"], [2.8, "lumen"], [4, "leave"]] },
      { name: "Phytate", color: PHYTATE, shape: "ring", size: 0.095, count: 5, group: "h2", path: [[0, "lumen"], [4, "lumen"]], to: 1.6 },
      { name: "Iron, zinc and calcium", color: READY, shape: "bead", size: 0.036, count: 8, group: "h", path: [[0, "lumen"], [2.8, "lumen"], [4, "leave"]] },
      { name: "Iron, zinc and calcium", color: READY, shape: "bead", size: 0.036, count: 5, group: "h2", path: [[0, "lumen"], [2, "lumen"], [2.6, "wall"], [3, "cell"], [4, "blood"]] },
    ],
    simplified: "Soaking happens in the kitchen, not in the gut; it is drawn here so the effect can be seen. The number set free is only an example.",
  },
  {
    id: "fibre", name: "Fibre and gut bacteria", setting: "large intestine", claim: "f-legume-gas",
    steps: [
      { title: "Fibre arrives whole", text: "The small intestine cannot digest fibre, so it reaches the large intestine.", refs: ["kiela-2016"] },
      { title: "Bacteria ferment it", text: "Bacteria break down the fibre they can use. Some of it, mostly the tougher kind, stays and adds bulk to stool.", refs: ["kiela-2016", "reynolds-2019"] },
      { title: "Fatty acids and gas form", text: "This makes short-chain fatty acids, and gas. More gas after beans is common at first and usually eases.", refs: ["kiela-2016", "winham-2011"] },
      { title: "The wall uses the acids", text: "Cells of the large intestine get most of their energy from one of them, butyrate. Some of the rest passes into the blood.", refs: ["kiela-2016"] },
    ],
    actors: [
      { name: "Fibre", color: FIBRE, shape: "bead", size: 0.034, count: 24, group: "x", chain: 12, path: [[0, "chain"], [1.3, "chain"], [2, "pieces"]], to: 2.1 },
      { name: "Tough fibre", color: "#5d4a31", shape: "bead", size: 0.034, count: 10, group: "y", chain: 10, path: [[0, "chain"], [3, "chain"], [4, "leave"]] },
      { name: "Bacteria", color: BACTERIA, shape: "rod", size: 0.034, count: 16, group: "m", path: [[0, "lumen"], [4, "lumen"]], from: 0.6 },
      { name: "Short-chain fatty acids", color: FAT, shape: "bead", size: 0.03, count: 20, group: "s", path: [[1.8, "lumen"], [3, "lumen"], [3.4, "wall"], [3.7, "cell"], [4, "blood"]], from: 1.9 },
      { name: "Gas", color: "#e8efe6", shape: "gas", size: 0.06, count: 8, group: "g", path: [[2, "lumen"], [3, "rise"], [4, "rise"]], from: 2.1 },
    ],
    simplified: "Many hundreds of kinds of bacteria are drawn as one, and a process of a day or more takes seconds.",
  },
  {
    id: "glycogen", name: "Glycogen in muscle", setting: "muscle", claim: "n-glycogen",
    steps: [
      { title: "Stored fuel", text: "Muscle keeps carbohydrate as glycogen, small balls made of many joined glucose units.", refs: ["murray-2018"] },
      { title: "Training uses it", text: "Hard work draws the stores down. A lifting session uses about 25% to 40%.", refs: ["murray-2018", "vigh-larsen-2021"] },
      { title: "A meal brings glucose", text: "After a meal, glucose moves from the blood into the muscle. Training and insulin both open the way in.", refs: ["murray-2018"] },
      { title: "The stores fill again", text: "The fastest refilling comes right after training. Very low stores can take close to a day.", refs: ["murray-2018"] },
    ],
    actors: [
      { name: "Glycogen", color: SUGAR, shape: "bead", size: 0.036, count: 63, group: "g", path: [[0, "store"], [4, "store"]] },
      { name: "Glycogen", color: SUGAR, shape: "bead", size: 0.036, count: 27, group: "g2", path: [[0, "store"], [1, "store"], [2, "fibre"]], to: 1.8 },
      { name: "Glucose from food", color: FAT, shape: "bead", size: 0.036, count: 27, group: "g2", path: [[2, "vessel"], [2.5, "vessel"], [3, "fibre"], [4, "store"]], from: 2 },
    ],
    simplified: "One short piece of one fibre stands for the whole muscle. The part used matches the reported range; everything else about the size is drawn.",
  },
];
