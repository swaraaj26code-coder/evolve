import assert from "node:assert/strict";
import { test } from "node:test";
import { FOOD_BY_ID, FOODS } from "@/data/foods";
import { METRICS } from "@/data/metrics";
import { PHASES } from "@/data/phases";
import { coverage } from "@/domain/coverage";
import { exampleEntries } from "@/domain/example";
import { build, canWeighCooked, eatenOn, firstItem, fromMenu, methodsFor, withSavedMeals } from "@/domain/meal-builder";
import { buildPlan } from "@/domain/plan";
import { checkpoints, estimatedMax, exerciseHistory, newBests } from "@/domain/progress";
import { resolveProfile } from "@/domain/resolve";
import { inPhase } from "@/domain/training";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import type { EvolveState } from "@/models/log";
import { checkState } from "@/store/schema";
import { INITIAL_STATE } from "@/store/storage";
import { SAMPLE_ADULT } from "./sample-adult";

const TODAY = "2026-03-18"; // a Wednesday
const set = { kg: 50, reps: 8, rir: 2 };
const near = (a: number, b: number, by = 0.001) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("the map shows nothing until something is recorded", () => {
  for (const c of Object.values(coverage(INITIAL_STATE, TODAY))) assert.deepEqual([c.exposure, c.last, c.recovery, c.measured], ["none", null, null, 0]);
});

test("coverage counts main muscles whole, helpers half, and only the last seven days", () => {
  const session = (date: string, n: number) => ({ date, sessionId: "lower-a", sets: { "back-squat": Array(n).fill(set) } });
  const c = coverage({ ...INITIAL_STATE, sessions: [session(TODAY, 4), session("2026-03-11", 5), session("2026-03-19", 9)] }, TODAY);
  assert.deepEqual([c.quads.direct, c.quads.weighted, c.quads.exposure, c.quads.last], [4, 4, "recorded", TODAY]);
  assert.deepEqual([c.adductors.indirect, c.adductors.weighted, c.adductors.exposure], [4, 2, "limited"]);
  assert.equal(c.chest.exposure, "none");
  const old = coverage({ ...INITIAL_STATE, sessions: [session("2026-01-01", 5)] }, TODAY);
  assert.deepEqual([old.quads.exposure, old.quads.direct, old.quads.last], ["limited", 0, "2026-01-01"]);
});

test("recovery and measurement marks come only from entries", () => {
  const c = coverage({ sessions: [], muscleNotes: [{ date: "2026-03-10", muscle: "quads", soreness: 2 }, { date: "2026-03-17", muscle: "quads", soreness: 4 }], measurements: [{ id: "a", date: TODAY, metric: "upper-arm", value: 30, source: "self", method: "Tape measure", verified: false }] }, TODAY);
  assert.equal(c.quads.recovery?.soreness, 4);
  assert.deepEqual([c.biceps.measured, c.triceps.measured, c.quads.measured], [1, 1, 0]);
});

test("strength estimates stay inside the range where they mean something", () => {
  near(estimatedMax({ kg: 100, reps: 10, rir: 1 })!, 133.333, 0.01);
  assert.equal(estimatedMax({ kg: 100, reps: 1, rir: 0 }), 100);
  assert.equal(estimatedMax({ kg: 100, reps: 15, rir: 0 }), null);
  assert.equal(estimatedMax({ kg: 0, reps: 8, rir: 0 }), null);
});

test("history, bests and checkpoints follow the records", () => {
  const sessions = ["2026-03-02", "2026-03-09", "2026-03-16"].map((date, i) => ({ date, sessionId: "lower-a", sets: { "back-squat": [{ ...set, kg: 50 + i * 5 }, { ...set, kg: 40 }] } }));
  assert.deepEqual(exerciseHistory([...sessions].reverse(), "back-squat").map((h) => h.topKg), [50, 55, 60]);
  assert.deepEqual(newBests(sessions, TODAY)[0], { slug: "back-squat", date: "2026-03-16", kg: 60, reps: 8, previous: 55 });
  const rows = checkpoints({ sessions, days: { "2026-03-03": { sleepHours: 7 }, "2026-03-04": { sleepHours: 8 } }, startedOn: "2026-03-02" }, TODAY);
  assert.deepEqual(rows.map((r) => [r.week, r.sessions, r.sets, r.sleep]), [[1, 1, 2, 7.5], [2, 1, 2, null], [3, 1, 2, null]]);
  assert.deepEqual(checkpoints({ sessions, days: {}, startedOn: null }, TODAY), []);
});

test("the year runs through five phases without a gap", () => {
  assert.deepEqual(PHASES.map((p) => p.name), ["Foundation", "Strength", "Hypertrophy", "Conditioning", "Consolidation"]);
  PHASES.forEach((p, i) => assert.equal(p.fromWeek, i ? PHASES[i - 1].toWeek + 1 : 1));
  assert.equal(PHASES.at(-1)!.toWeek, 52);
  assert.deepEqual(inPhase(EXERCISE_BY_SLUG["back-squat"], PHASES[1]).reps, [6, 8]);
  assert.deepEqual(inPhase(EXERCISE_BY_SLUG["push-up"], PHASES[1]).reps, EXERCISE_BY_SLUG["push-up"].reps);
});

test("cooked weight is turned back into raw before the raw table is used", () => {
  const raw = build([{ food: "rice", grams: 60, basis: "raw", method: "boiled" }]);
  const cooked = build([{ food: "rice", grams: 60 * FOOD_BY_ID.rice.yield, basis: "cooked", method: "boiled" }]);
  near(cooked.nutrition.kcal, raw.nutrition.kcal);
  assert.match(cooked.items[0].conversion!, /168 g cooked ÷ 2.8 = 60 g raw/);
  near(raw.nutrition.kcal, (FOOD_BY_ID.rice.per100.kcal! * 60) / 100);
  assert.equal(raw.items[0].conversion, null);
});

test("a cooked weight is offered only where a yield is documented for that method", () => {
  assert.ok(canWeighCooked(FOOD_BY_ID.rice, "boiled"));
  assert.ok(!canWeighCooked(FOOD_BY_ID.rice, "fried"));
  assert.ok(!canWeighCooked(FOOD_BY_ID.chana, "roasted"), "roasting dries chana; the boiled yield would be wrong");
  assert.ok(!canWeighCooked(FOOD_BY_ID.potato, "boiled"));
  assert.ok(canWeighCooked(FOOD_BY_ID.atta, "roasted"));
});

test("a missing nutrient is reported, not counted as zero", () => {
  const meal = build([firstItem(FOOD_BY_ID.paneer), firstItem(FOOD_BY_ID.spinach)]);
  assert.deepEqual(meal.gaps.b12, ["Paneer"]);
  assert.equal(meal.gaps.protein, undefined);
});

test("cooking shows a range for vitamin C and leaves raw food alone", () => {
  const raw = build([{ food: "guava", grams: 100, basis: "raw", method: "raw" }]);
  assert.equal(raw.vitaminC, null);
  const cooked = build([{ food: "spinach", grams: 100, basis: "raw", method: "boiled" }]), all = cooked.nutrition.vitC;
  near(cooked.vitaminC!.low, all * 0.29); near(cooked.vitaminC!.high, all * 0.9);
});

test("every food can be added, and its first method is one it offers", () => {
  for (const f of FOODS) { const item = firstItem(f); assert.ok(item.grams > 0 && methodsFor(f).includes(item.method), f.id); assert.ok(f.source.length > 5, `${f.id} has a source`); }
});

test("a saved meal takes its place in the week and in what was eaten", () => {
  const plan = buildPlan(resolveProfile(SAMPLE_ADULT), 1);
  const meal = { id: "m1", name: "Dal rice", items: [firstItem(FOOD_BY_ID.rice), firstItem(FOOD_BY_ID["toor-dal"])] };
  const state: EvolveState = { ...INITIAL_STATE, meals: [meal], mealPlan: { [`${TODAY}:lunch`]: "m1" }, days: { [TODAY]: { done: ["lunch"] } }, intake: [{ id: "x", date: TODAY, name: "Guava", items: [{ food: "guava", grams: 100, basis: "raw", method: "raw" }] }] };
  const week = withSavedMeals(plan, state, TODAY);
  assert.equal(week.menu[2].meals[1].name, "Dal rice");
  assert.equal(week.menu[1].meals[1].name, plan.menu[1].meals[1].name);
  const eaten = eatenOn(state, week, TODAY, 2);
  assert.equal(eaten.count, 2);
  near(eaten.nutrition.protein, build(meal.items).nutrition.protein + FOOD_BY_ID.guava.per100.protein!);
  assert.equal(withSavedMeals(plan, INITIAL_STATE, TODAY), plan);
});

test("a menu dish keeps its nutrition when opened in the lab", () => {
  const plan = buildPlan(resolveProfile(SAMPLE_ADULT), 1);
  for (const day of plan.menu) for (const meal of day.meals) near(build(fromMenu(meal)).nutrition.kcal, meal.nutrition.kcal, 0.5);
});

test("saved data is checked field by field", () => {
  assert.ok(checkState(INITIAL_STATE));
  assert.ok(checkState({ ...INITIAL_STATE, answers: SAMPLE_ADULT, ...exampleEntries(TODAY) }));
  const bad = [{ version: 2 }, { startedOn: "yesterday" }, { answers: { age: -4 } }, { meals: [{ id: "a", name: "x", items: [{ food: "__proto__", grams: 1, basis: "raw", method: "raw" }] }] }, { measurements: [{ id: "a", date: TODAY, metric: "hba1c", value: 900, source: "lab", method: "x", verified: true }] }, { muscleNotes: [{ date: TODAY, muscle: "toString", soreness: 1 }] }];
  for (const change of bad) assert.equal(checkState({ ...INITIAL_STATE, ...change }), null, JSON.stringify(change));
  assert.ok(!("extra" in checkState({ ...INITIAL_STATE, extra: 1 })!));
  for (const m of METRICS) assert.ok(m.min < m.max && m.methods.length > 0);
});
