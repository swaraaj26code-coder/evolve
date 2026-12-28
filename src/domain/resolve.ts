import type { AnswerKey, Answers, Origin, Profile, Resolved } from "@/models/profile";

/** Stand-in until a person answers: the middle of the ICMR-NIN 2020 reference man (65 kg, 177 cm) and woman (55 kg, 162 cm), aged 19 to 39. */
export const REFERENCE_ADULT = { age: 29, heightCm: 169.5, weightKg: 60 } as const;

/**
 * Turns what a person has answered into a complete profile.
 * Anything not answered is either assumed (a stated, changeable default) or left missing.
 */
export function resolveProfile(answers: Answers): Profile {
  const given = <K extends AnswerKey, D>(key: K, fallback: D, origin: Origin): Resolved<NonNullable<Answers[K]> | D> => {
    const value = answers[key];
    return value === undefined || value === null
      ? { value: fallback, origin }
      : { value: value as NonNullable<Answers[K]>, origin: "given" };
  };

  return {
    age: given("age", REFERENCE_ADULT.age, "assumed"),
    sex: given("sex", null, "missing"),
    heightCm: given("heightCm", REFERENCE_ADULT.heightCm, "assumed"),
    weightKg: given("weightKg", REFERENCE_ADULT.weightKg, "assumed"),
    waistCm: given("waistCm", null, "missing"),
    goal: given("goal", "balanced", "assumed"),

    eggs: given("eggs", false, "missing"),
    dairy: given("dairy", false, "missing"),
    soy: given("soy", false, "missing"),
    whey: given("whey", false, "missing"),
    allergies: given("allergies", [], "missing"),
    gutSymptoms: given("gutSymptoms", false, "missing"),
    reflux: given("reflux", false, "missing"),
    teaWithMeals: given("teaWithMeals", false, "missing"),
    budgetPerDay: given("budgetPerDay", null, "missing"),
    cookMinutes: given("cookMinutes", 60, "assumed"),

    city: given("city", "mumbai", "assumed"),
    wake: given("wake", "06:15", "assumed"),
    workStart: given("workStart", "09:30", "assumed"),
    workEnd: given("workEnd", "19:00", "assumed"),
    commuteMinutes: given("commuteMinutes", 45, "assumed"),
    trainAt: given("trainAt", "06:45", "assumed"),
    sleepHours: given("sleepHours", 7.5, "assumed"),
    steps: given("steps", 5000, "assumed"),

    experience: given("experience", "none", "missing"),
    daysPerWeek: given("daysPerWeek", 3, "assumed"),
    equipment: given("equipment", "bodyweight", "missing"),

    screening: given("screening", null, "missing"),
    pregnant: given("pregnant", false, "missing"),
  };
}

export interface MissingItem {
  key: AnswerKey | "bloodPressure";
  label: string;
  /** What knowing it would change. */
  changes: string;
  step: "body" | "food" | "day" | "training" | "health";
}

const MISSING: MissingItem[] = [
  { key: "weightKg", label: "Weight", changes: "Sets protein and energy. Until then the plan uses a 60 kg reference adult.", step: "body" },
  { key: "heightCm", label: "Height", changes: "Sets energy. Until then the plan uses the ICMR-NIN reference adult.", step: "body" },
  { key: "age", label: "Age", changes: "Sets energy and which advice is suitable.", step: "body" },
  { key: "sex", label: "Sex", changes: "Narrows your energy estimate by about 170 kcal and picks the right nutrient targets.", step: "body" },
  { key: "waistCm", label: "Waist", changes: "Decides whether the plan should hold, add or trim weight.", step: "body" },
  { key: "goal", label: "What you want most", changes: "Sets the energy target. Until then the plan holds your weight.", step: "body" },
  { key: "dairy", label: "Milk, curd and paneer", changes: "Opens the easiest sources of calcium and vitamin B12 in this diet.", step: "food" },
  { key: "eggs", label: "Eggs", changes: "Opens the simplest complete protein. Left out of the menu until you say yes.", step: "food" },
  { key: "soy", label: "Soy chunks and tofu", changes: "Opens the cheapest concentrated protein in the shops.", step: "food" },
  { key: "allergies", label: "Allergies", changes: "Swaps out anything unsafe before you cook it.", step: "food" },
  { key: "gutSymptoms", label: "Digestive symptoms", changes: "Sets how quickly fibre and pulses go up.", step: "food" },
  { key: "reflux", label: "Acid reflux", changes: "Moves dinner earlier and adds a walk after it.", step: "food" },
  { key: "wake", label: "Waking time", changes: "Every meal, session and bedtime is placed from it. We assume 06:15.", step: "day" },
  { key: "commuteMinutes", label: "Travel time to work", changes: "Decides when dinner is realistic. We assume 45 minutes each way.", step: "day" },
  { key: "steps", label: "Daily steps", changes: "Refines your energy estimate and your walking goal.", step: "day" },
  { key: "sleepHours", label: "Usual sleep", changes: "Shows whether sleep or training should come first.", step: "day" },
  { key: "experience", label: "Training history", changes: "Sets how many sets you start with.", step: "training" },
  { key: "daysPerWeek", label: "Days you can train", changes: "Decides how the week is split. We assume three.", step: "training" },
  { key: "equipment", label: "Equipment", changes: "Picks exercises you can actually do.", step: "training" },
  { key: "screening", label: "Health screening", changes: "Tells you whether to see a doctor before harder training.", step: "health" },
  { key: "bloodPressure", label: "Blood pressure", changes: "A home reading is the one health measure worth starting with.", step: "health" },
];

export function missingItems(answers: Answers, hasBloodPressure: boolean): MissingItem[] {
  return MISSING.filter((item) =>
    item.key === "bloodPressure" ? !hasBloodPressure : answers[item.key] === undefined,
  );
}
