import assert from "node:assert/strict";
import { test } from "node:test";
import { FOOD_BY_ID } from "@/data/foods";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { MEALS, WEEK_MENU } from "@/data/meals";
import { adequacy } from "@/domain/adequacy";
import { restingEnergy } from "@/domain/energy";
import { classifyAha, classifyEsc, classifyWaist } from "@/domain/health";
import { buildPlan } from "@/domain/plan";
import { readiness } from "@/domain/recovery";
import { resolveProfile } from "@/domain/resolve";
import { buildDay, dayTimes } from "@/domain/schedule";
import { projectWeight, stressTests } from "@/domain/simulate";
import { nextTarget, weeklySets } from "@/domain/training";
import type { Allergen, Answers } from "@/models/profile";
import { ALLOWANCES, CLAIMS, INTERACTIONS, REFERENCE_BY_ID, SUPPLEMENTS } from "@/research";
import { INITIAL_STATE, parseState } from "@/store/storage";
import { SAMPLE_ADULT } from "./sample-adult";

const adult = resolveProfile(SAMPLE_ADULT);
const plan = buildPlan(adult, 1);
const withAnswers = (change: Partial<Answers>) => resolveProfile({ ...SAMPLE_ADULT, ...change });
const foodsIn = (p: ReturnType<typeof buildPlan>) => p.menu.flatMap((d) => d.meals.flatMap((m) => [...m.items, ...(m.part?.items ?? [])])).map(([id]) => id);

test("resting energy matches the published equation", () => {
  assert.equal(restingEnergy(70, 175, 30, "male"), 1648.75);
  assert.equal(restingEnergy(70, 175, 30, "female"), 1482.75);
});

test("the menu meets the sample adult's energy and protein targets", () => {
  assert.ok(Math.abs(plan.average.kcal - plan.energy.target) < 75);
  assert.ok(Math.abs(plan.average.protein - plan.macros.protein.mid) < 6);
  assert.ok((plan.average.sat * 9) / plan.average.kcal < 0.1, "saturated fat under 10% of energy");
});

test("macros add up to the energy target", () => {
  const { protein, fat, carb } = plan.macros;
  assert.ok(Math.abs(protein.mid * 4 + fat.mid * 9 + carb.mid * 4 - plan.energy.target) < 1);
});

test("no allergen reaches the plate, alone or combined", () => {
  const all: Allergen[] = ["egg", "dairy", "soy", "gluten", "peanut", "treenut", "sesame"];
  for (const allergies of [...all.map((a) => [a]), all]) {
    const menu = foodsIn(buildPlan(withAnswers({ allergies }), 1));
    for (const id of menu) for (const a of allergies) assert.ok(!FOOD_BY_ID[id].tags.includes(a), `${id} contains ${a}`);
  }
});

test("foods the person does not eat are never planned", () => {
  const groups = foodsIn(buildPlan(withAnswers({ eggs: false, dairy: false, soy: false, whey: false }), 1)).map((id) => FOOD_BY_ID[id]);
  assert.ok(groups.every((f) => f.group !== "Eggs" && f.group !== "Dairy" && !f.tags.includes("soy")));
});

test("no calorie deficit without a reason for one", () => {
  const lean = buildPlan(withAnswers({ goal: "lose", weightKg: 62, waistCm: 74 }), 1);
  assert.equal(lean.energy.reason, "lose-not-needed");
  assert.equal(buildPlan(withAnswers({ goal: "lose", weightKg: 50 }), 1).energy.reason, "underweight");
  assert.equal(buildPlan(withAnswers({ goal: "gain", waistCm: 92 }), 1).energy.reason, "waist-high");
  assert.equal(buildPlan(withAnswers({ goal: "lose", age: 16 }), 1).energy.change, 0);
});

test("each tracked muscle is trained twice a week within a sane range", () => {
  const sets = weeklySets(plan.week);
  for (const m of ["chest", "lats", "quads", "hamstrings", "glutes"] as const) assert.ok(sets[m] >= 8 && sets[m] <= 16, `${m}: ${sets[m]}`);
});

test("every plan builds for all equipment, days and experience", () => {
  for (const equipment of ["gym", "dumbbells", "bodyweight"] as const)
    for (const daysPerWeek of [2, 3, 4] as const)
      for (const experience of ["none", "some", "regular"] as const)
        for (const week of [1, 12, 30, 60]) {
          const p = buildPlan(withAnswers({ equipment, daysPerWeek, experience }), week);
          assert.equal(p.week.filter((d) => d.session).length, daysPerWeek);
          for (const d of p.week) for (const e of d.session?.exercises ?? []) assert.ok(EXERCISE_BY_SLUG[e.slug]);
        }
});

test("the day is in order, and coffee stays clear of lunch", () => {
  for (let d = 0; d < 7; d++) {
    const starts = buildDay(adult, plan, d).map((e) => e.start);
    assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  }
  const t = dayTimes(adult, 45);
  assert.ok(Math.abs(t.lunch - t.lastCaffeine) >= 60);
  assert.ok(t.dinner >= 19 * 60 + adult.commuteMinutes.value, "dinner waits for the commute");
});

test("progression adds repetitions, then weight, and backs off", () => {
  const press = EXERCISE_BY_SLUG["dumbbell-bench-press"];
  const set = (reps: number, rir: number) => [{ kg: 20, reps, rir }, { kg: 20, reps, rir }];
  assert.equal(nextTarget(press, undefined, 2).action, "start");
  assert.equal(nextTarget(press, set(9, 2), 2).action, "add-reps");
  assert.equal(nextTarget(press, set(12, 2), 2).action, "add-load");
  assert.equal(nextTarget(press, set(4, 0), 2).action, "reduce");
});

test("readiness follows its stated rules", () => {
  assert.equal(readiness(undefined, []).level, "no-check-in");
  assert.equal(readiness({ done: [], sleepHours: 7.5, energy: 4, soreness: 2 }, []).level, "as-planned");
  assert.equal(readiness({ done: [], sleepHours: 6 }, []).level, "one-set-less");
  assert.equal(readiness({ done: [], sleepHours: 4 }, []).level, "easy-day");
});

test("blood pressure and waist cut-offs", () => {
  assert.equal(classifyEsc(119, 69).level, "usual");
  assert.equal(classifyEsc(118, 72).level, "raised");
  assert.equal(classifyEsc(135, 90).level, "high");
  assert.equal(classifyEsc(182, 100).level, "severe");
  assert.equal(classifyAha(132, 78).label, "Stage 1");
  assert.equal(classifyWaist(89, "male"), "watch");
  assert.equal(classifyWaist(90, "male"), "act");
});

test("projection and stress tests give finite, ordered results", () => {
  const [high, mid, low] = projectWeight(plan, 70, 12).map((p) => p.end);
  assert.ok(high < mid && mid < low);
  const tests = stressTests(adult, plan);
  assert.equal(tests.length, 13);
  for (const t of tests) assert.ok(!/NaN|undefined|Infinity/.test(t.result), t.result);
});

test("every citation, interaction and meal link resolves", () => {
  const claimIds = new Set(CLAIMS.map((c) => c.id));
  for (const x of [...CLAIMS, ...INTERACTIONS, ...SUPPLEMENTS]) for (const r of x.refs) assert.ok(REFERENCE_BY_ID[r], `${x.id} -> ${r}`);
  for (const t of stressTests(adult, plan)) for (const c of t.claims) assert.ok(claimIds.has(c), c);
  for (const m of MEALS) for (const i of m.interactions) assert.ok(INTERACTIONS.some((x) => x.id === i), i);
  for (const d of WEEK_MENU) for (const id of Object.values(d)) assert.ok(MEALS.some((m) => m.id === id));
  assert.equal(adequacy(plan.average, ALLOWANCES, "male").length, 19);
});

test("a damaged backup is refused", () => {
  assert.equal(parseState("{"), null);
  assert.equal(parseState('{"version":2}'), null);
  assert.ok(parseState(JSON.stringify(INITIAL_STATE)));
});

test("a new person starts with nothing filled in, and gets a plan that says so", () => {
  assert.deepEqual(INITIAL_STATE.answers, {});
  const unknown = resolveProfile({});
  for (const key of Object.keys(unknown) as (keyof typeof unknown)[]) assert.notEqual(unknown[key].origin, "given", key);
  const p = buildPlan(unknown, 1);
  assert.ok(Number.isFinite(p.energy.target) && p.average.protein > 30);
  assert.ok(foodsIn(p).every((id) => !["Eggs", "Dairy"].includes(FOOD_BY_ID[id].group)), "foods nobody agreed to are left out");
});
