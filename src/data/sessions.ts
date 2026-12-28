import type { Equipment } from "@/models/profile";

/** One place in a session, with the exercise used for each kind of equipment. */
export interface Slot {
  gym: string;
  dumbbells: string;
  bodyweight: string;
  /** Main lifts gain sets first as the plan progresses. */
  tier: "main" | "support";
}

export interface SessionTemplate {
  id: string;
  name: string;
  focus: string;
  slots: Slot[];
}

const slot = (gym: string, dumbbells: string, bodyweight: string, tier: Slot["tier"] = "main"): Slot => ({
  gym,
  dumbbells,
  bodyweight,
  tier,
});

const same = (slug: string, tier: Slot["tier"] = "support") => slot(slug, slug, slug, tier);

const SQUAT = slot("back-squat", "goblet-squat", "slow-squat");
const PRESS = slot("dumbbell-bench-press", "floor-press", "push-up");
const ROW = slot("seated-cable-row", "one-arm-row", "table-row");
const LEG_CURL = slot("seated-leg-curl", "sliding-leg-curl", "sliding-leg-curl");
const HINGE = slot("romanian-deadlift", "romanian-deadlift", "single-leg-rdl");
const PULL_DOWN = slot("lat-pulldown", "assisted-pull-up", "assisted-pull-up");
const OVERHEAD = slot("dumbbell-shoulder-press", "dumbbell-shoulder-press", "pike-push-up");
const SPLIT = same("split-squat");
const LEG_PRESS = slot("leg-press", "step-up", "step-up");
const INCLINE = slot("incline-dumbbell-press", "feet-raised-push-up", "feet-raised-push-up");
const ROW_TWO = slot("chest-supported-row", "one-arm-row", "table-row");
const THRUST = slot("hip-thrust", "hip-thrust", "single-leg-hip-thrust");
const REAR = slot("face-pull", "reverse-fly", "prone-y-raise", "support");
const SIDE = same("lateral-raise");
const CURL = same("dumbbell-curl");
const TRICEPS = same("overhead-triceps-extension");
const CALF = same("calf-raise");
const PLANK = same("plank");
const PUSH_UP = same("push-up");
const DEAD_BUG = same("dead-bug");
const CARRY = same("farmers-carry");
const HOPS = same("low-hops");

export const TEMPLATES: Record<string, SessionTemplate> = {
  "full-a": {
    id: "full-a",
    name: "Full body A",
    focus: "Squat, push and row",
    slots: [HOPS, SQUAT, PRESS, ROW, LEG_CURL, SIDE, PLANK],
  },
  "full-b": {
    id: "full-b",
    name: "Full body B",
    focus: "Hinge, pull down and press overhead",
    slots: [HINGE, PULL_DOWN, OVERHEAD, SPLIT, CURL, TRICEPS, CALF],
  },
  "full-c": {
    id: "full-c",
    name: "Full body C",
    focus: "Legs, incline push and hips",
    slots: [HOPS, LEG_PRESS, INCLINE, ROW_TWO, THRUST, REAR, CARRY],
  },
  "upper-a": {
    id: "upper-a",
    name: "Upper body A",
    focus: "Push and row",
    slots: [PRESS, ROW, OVERHEAD, PULL_DOWN, SIDE, TRICEPS],
  },
  "lower-a": {
    id: "lower-a",
    name: "Lower body A",
    focus: "Squat and hinge",
    slots: [HOPS, SQUAT, HINGE, LEG_CURL, CALF, PLANK],
  },
  "upper-b": {
    id: "upper-b",
    name: "Upper body B",
    focus: "Pull down and incline push",
    slots: [INCLINE, PULL_DOWN, PUSH_UP, ROW_TWO, REAR, CURL, SIDE],
  },
  "lower-b": {
    id: "lower-b",
    name: "Lower body B",
    focus: "Single leg and hips",
    slots: [HOPS, LEG_PRESS, THRUST, LEG_CURL, SPLIT, CALF, DEAD_BUG],
  },
  "short-a": {
    id: "short-a",
    name: "Full body A",
    focus: "Squat, push and row",
    slots: [HOPS, SQUAT, PRESS, ROW, LEG_CURL, SIDE, DEAD_BUG],
  },
  "short-b": {
    id: "short-b",
    name: "Full body B",
    focus: "Hinge, pull down and press overhead",
    slots: [HOPS, HINGE, PULL_DOWN, OVERHEAD, SPLIT, CURL, CARRY],
  },
};

export type DayKind = { kind: "strength"; template: string } | { kind: "aerobic" } | { kind: "easy" };

const S = (template: string): DayKind => ({ kind: "strength", template });
const AEROBIC: DayKind = { kind: "aerobic" };
const EASY: DayKind = { kind: "easy" };

/** Monday to Sunday, by number of strength days a week. */
export const WEEK_PLANS: Record<2 | 3 | 4, DayKind[]> = {
  2: [S("short-a"), AEROBIC, EASY, S("short-b"), AEROBIC, AEROBIC, EASY],
  3: [S("full-a"), AEROBIC, S("full-b"), EASY, S("full-c"), AEROBIC, EASY],
  4: [S("upper-a"), S("lower-a"), AEROBIC, S("upper-b"), S("lower-b"), AEROBIC, EASY],
};

export function exerciseFor(slotDef: Slot, equipment: Equipment): string {
  return slotDef[equipment];
}
