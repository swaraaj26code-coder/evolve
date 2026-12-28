import type { Profile } from "@/models/profile";
import type { Phase } from "@/data/phases";
import type { Plan } from "./plan";
import { averageNutrition, buildMenu, nutritionOf, type Portion } from "./food";
import { nextTarget, planWeek, sessionMinutes, weeklySets } from "./training";
import { readiness } from "./recovery";
import { dayTimes } from "./schedule";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { FOOD_BY_ID } from "@/data/foods";
import type { Nutrition } from "@/models/food";

/** Energy stored or lost with each kg of body weight. A rough average: fat holds more, muscle far less. */
const KCAL_PER_KG = 7700;
/** Expenditure falls or rises by about 22 kcal a day for each kg of change, which slows the drift. */
const KCAL_PER_KG_BODY = 22;

export interface WeightPath { label: string; end: number }

/** What happens to weight if the energy estimate is right, 10% too high or 10% too low, eating the target every day. */
export function projectWeight(plan: Plan, weightKg: number, weeks: number): WeightPath[] {
  const run = (maintenance: number) => {
    let change = 0;
    for (let day = 0; day < weeks * 7; day++) change += (plan.energy.target - maintenance - change * KCAL_PER_KG_BODY) / KCAL_PER_KG;
    return weightKg + change;
  };
  return [
    { label: "You burn more than estimated", end: run(plan.energy.maintenance.high) },
    { label: "The estimate is right", end: run(plan.energy.maintenance.mid) },
    { label: "You burn less than estimated", end: run(plan.energy.maintenance.low) },
  ];
}

export interface StressResult {
  id: string;
  title: string;
  /** What was fed to the engine. */
  test: string;
  /** What came out, computed from the person's own plan. */
  result: string;
  biology: string;
  signs: string;
  adjust: string;
  doctor: string;
  claims: string[];
}

const n = (v: number, digits = 0) => v.toLocaleString("en-IN", { maximumFractionDigits: digits });

function menuAverage(profile: Profile, portion: Portion, keep: (foodGroup: string, id: string) => boolean = () => true): Nutrition {
  const menu = buildMenu(profile, portion);
  return averageNutrition(menu.map((d) => {
    const items = d.meals.flatMap((m) => [...m.items, ...(m.part?.items ?? [])]).filter(([id]) => keep(FOOD_BY_ID[id].group, id));
    return nutritionOf(items);
  }));
}

/** Thirteen ways the plan can go wrong, run through the same engine that builds it. */
export function stressTests(profile: Profile, plan: Plan): StressResult[] {
  const w = profile.weightKg.value;
  const base = plan.average;
  const sets = weeklySets(plan.week);
  const noPart = menuAverage(profile, plan.portion, (g, id) => !["Eggs", "Dairy"].includes(g) && !["tofu", "soy-chunks", "whey"].includes(id));
  const noGreens = menuAverage(profile, plan.portion, (g) => !["Pulses", "Leafy vegetables", "Nuts and seeds"].includes(g));
  const plain = menuAverage(profile, plan.portion, (g) => !["Pulses", "Leafy vegetables", "Vegetables", "Fruit"].includes(g));
  const oneDay = plan.menu[0].nutrition;
  const heavy: Phase = { ...plan.phase, setsMain: plan.phase.setsMain * 2, setsSupport: plan.phase.setsSupport * 2 };
  const heavyWeek = planWeek(profile, heavy);
  const chestHeavy = weeklySets(heavyWeek);
  const longest = Math.max(...heavyWeek.map((d) => (d.session ? sessionMinutes(d.session) : 0)));
  const strengthDays = plan.week.filter((d) => d.session).length;
  const half = plan.week.map((d, i) => (d.session && plan.week.slice(0, i).filter((x) => x.session).length >= Math.ceil(strengthDays / 2) ? { ...d, session: null } : d));
  const tired = { done: [], sleepHours: 5.5, energy: 2, soreness: 4 };
  const under = readiness({ done: [], sleepHours: 4.5 }, []);
  const poor = readiness(tired, [tired, tired, tired]);
  const stall = nextTarget(EXERCISE_BY_SLUG["dumbbell-bench-press"], [{ kg: 20, reps: 5, rir: 0 }, { kg: 20, reps: 5, rir: 0 }], plan.phase.rir);
  const times = dayTimes(profile, 45);
  const refluxGap = times.bed - times.dinner;
  const lowEnergy = 600;
  const lowFat = (plan.energy.target * 0.12) / 9;
  const missedDinners = base.protein - (plan.menu.reduce((s, d) => s + d.meals[3].nutrition.protein, 0) / 7) * (3 / 7);

  return [
    { id: "low-protein", title: "Too little protein", test: "Leave out the eggs, dairy, soy and whey, and change nothing else.", result: `Protein falls from ${n(base.protein)} g to ${n(noPart.protein)} g a day, or ${n(noPart.protein / w, 1)} g per kg.`, biology: "Muscle repairs itself from amino acids. With too few, training still works, but gives back less.", signs: "Lifts stall while sleep and effort are fine. You are often hungry soon after meals.", adjust: "Put back one protein serving at each meal: two eggs, a bowl of curd or 25 g of dry soy chunks.", doctor: "Swelling in the feet, or weight loss you did not plan.", claims: ["n-protein-daily", "n-protein-meal"] },
    { id: "low-energy", title: "Too little food overall", test: `Eat ${lowEnergy} kcal below what you use, every day.`, result: `Weight would fall by about ${n((lowEnergy * 7) / KCAL_PER_KG, 1)} kg a week at first.`, biology: "The body saves energy by moving less, and by slowing repair and hormone production.", signs: "Weight falls two weeks running, mood and sleep dip, lifts go backwards.", adjust: "Add about 200 kcal a day from rice, chapati, nuts or milk. Check the trend again after two weeks.", doctor: "Losing more than 5% of your weight in six months without trying.", claims: ["n-energy-calibrate"] },
    { id: "high-volume", title: "Too much training", test: "Double every set in your week.", result: `Chest goes from ${n(sets.chest ?? 0, 1)} to ${n(chestHeavy.chest ?? 0, 1)} sets a week, and the longest session takes ${longest} minutes.`, biology: "Each added set builds less than the one before, while tiredness keeps adding up.", signs: "Repetitions fall two sessions in a row. Soreness lasts beyond three days.", adjust: "Go back to the planned sets. If you already feel worn out, halve them for one week.", doctor: "Dark brown urine after training, or swelling with severe pain. Go the same day.", claims: ["t-volume", "t-deload", "t-injury"] },
    { id: "low-sleep", title: "Too little sleep", test: "Check in after four and a half hours of sleep.", result: `The app answers: ${under.title.toLowerCase()}. ${under.text}`, biology: "Short sleep raises effort and appetite, and slows reactions.", signs: "Energy of 1 or 2 on most mornings. You need an alarm and still feel unrefreshed.", adjust: "Bring bedtime forward by 30 minutes before changing anything else.", doctor: "Loud snoring with pauses, or poor sleep on three nights a week for three months.", claims: ["r-sleep-duration", "r-sleep-performance"] },
    { id: "low-fat", title: "Too little fat", test: "Cut fat to 12% of energy.", result: `That is ${n(lowFat)} g a day. Your plan holds ${n(base.fat)} g, and the lower edge is ${n(plan.macros.fat.low)} g.`, biology: "Fat carries vitamins A, D, E and K, and supplies two fats the body cannot make.", signs: "Meals do not satisfy. Skin becomes dry.", adjust: "Keep the measured oil in each dish and the daily nuts or seeds.", doctor: "Pale, greasy stools that are hard to flush.", claims: ["n-fat-range", "n-omega3"] },
    { id: "low-fibre", title: "Too little fibre", test: "Take out pulses, vegetables and fruit.", result: `Fibre drops from ${n(base.fibre)} g to ${n(plain.fibre)} g a day.`, biology: "Fibre feeds gut bacteria, softens stools and slows the rise in blood sugar.", signs: "Hard stools, or fewer than three a week.", adjust: "Bring back one pulse and two vegetables a day, and add more each week.", doctor: "Blood in the stool, or a change in bowel habit lasting over three weeks.", claims: ["n-fibre"] },
    { id: "low-iron", title: "Too little iron", test: "Take out pulses, leafy vegetables, nuts and seeds.", result: `Iron drops from ${n(base.fe, 1)} mg to ${n(noGreens.fe, 1)} mg a day.`, biology: "Iron carries oxygen in the blood. Plant iron is absorbed less well than iron from meat.", signs: "Unusual tiredness, breathlessness on stairs, pale inner eyelids. These have many causes.", adjust: "Put pulses back and eat them with lemon, tomato or guava. Keep tea an hour away.", doctor: "Ask for a blood count and ferritin before taking iron tablets.", claims: ["n-iron"] },
    { id: "low-variety", title: "The same food every day", test: "Eat Monday's menu all week.", result: `Vitamin A becomes ${n(oneDay.vitA)} µg a day against ${n(base.vitA)}, calcium ${n(oneDay.ca)} mg against ${n(base.ca)}, and folate ${n(oneDay.folate)} µg against ${n(base.folate)}.`, biology: "No single food holds everything, so gaps in one day are usually filled by the next.", signs: "You use fewer than about 15 different plant foods in a week.", adjust: "Rotate the pulse, the grain and the vegetable. Keep the pattern the same.", doctor: "Sores at the corners of the mouth, or numb hands and feet.", claims: ["n-dietary-pattern"] },
    { id: "high-fibre", title: "More fibre than your gut likes", test: "Start the full menu on day one.", result: `The full menu holds about ${n(base.fibre)} g of fibre a day, far more than most people eat.`, biology: "Gut bacteria ferment pulses into gas. They adapt over a few weeks.", signs: "Bloating, cramps or loose stools within a day of a big pulse meal.", adjust: "Halve the pulses and use rice in place of bhakri for two weeks, then step up weekly. Soak and cook pulses until soft.", doctor: "Weight loss, night-time symptoms, vomiting or blood.", claims: ["n-fibre", "f-legume-gas"] },
    { id: "missed", title: "Missed meals and sessions", test: "Skip three dinners and half the strength sessions.", result: `Protein averages ${n(missedDinners)} g a day. ${strengthDays - Math.floor(strengthDays / 2)} sessions still give the chest ${n(weeklySets(half).chest ?? 0, 1)} sets and the thighs ${n(weeklySets(half).quads ?? 0, 1)}.`, biology: "Strength holds for weeks on much less work than it took to build.", signs: "Two weeks in a row with half the plan ticked.", adjust: "Do the next planned session. Do not double up. Choose three days a week if four keeps failing.", doctor: "Not needed, unless illness is the reason.", claims: ["t-frequency", "t-novice-response"] },
    { id: "stall", title: "No progress for weeks", test: "Log 5 repetitions with nothing in reserve on a lift that asks for at least 6.", result: `The app answers: ${stall.text}`, biology: "Gains slow with experience, and people respond very differently to the same plan.", signs: "No added weight or repetitions on most lifts for four weeks.", adjust: "Check attendance, effort, sleep and food in that order. Only then add a set or two.", doctor: "Strength falling on every lift, with tiredness that rest does not fix.", claims: ["t-novice-response", "t-overload"] },
    { id: "low-recovery", title: "Not recovering", test: "Check in tired, sore and short of sleep on four of eight days.", result: `The app answers: ${poor.title.toLowerCase()}. ${poor.text}`, biology: "Training only helps once the body has rebuilt.", signs: "A resting heart rate well above your normal, low mood, and repetitions falling.", adjust: "Halve the sets for a week and protect sleep. Keep walking.", doctor: "Tiredness that lasts more than two weeks of easier training.", claims: ["t-deload", "r-sleep-duration"] },
    { id: "reflux", title: "Reflux gets worse", test: "Compare dinner with your bedtime.", result: `Your day leaves ${n(refluxGap / 60, 1)} hours between dinner and lights out. Three is the aim.`, biology: "Lying down with a full stomach lets acid reach the gullet more easily.", signs: "Burning or a sour taste after dinner or at night, more often than before.", adjust: "Move dinner to work or shrink it, take the walk, halve pulses at dinner and raise the head of the bed.", doctor: "Twice a week or more for several weeks. The same day for trouble or pain when swallowing. At once for vomiting blood or black stools.", claims: ["g-reflux"] },
  ];
}
