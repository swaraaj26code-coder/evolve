"use client";

import { ChoiceField, CheckField, NumberField, SelectField, TimeField } from "@/components/ui/field";
import { CITIES } from "@/data/cities";
import { SCREENING } from "@/data/screening";
import type { Allergen, AnswerKey, Answers } from "@/models/profile";

export type StepId = "body" | "food" | "day" | "training" | "health";
export type Errors = Partial<Record<AnswerKey, string>>;

export interface StepProps {
  answers: Answers;
  errors: Errors;
  set: <K extends AnswerKey>(key: K, value: Answers[K] | undefined) => void;
}

export const STEPS: { id: StepId; title: string; lead: string }[] = [
  { id: "body", title: "Your body", lead: "Leave anything you do not know. The plan will say what it had to assume." },
  { id: "food", title: "What you eat", lead: "Foods you have not said yes to stay out of the plan." },
  { id: "day", title: "Your day", lead: "Meals, training and sleep are placed around these times." },
  { id: "training", title: "Training", lead: "This sets how much you start with and which exercises you see." },
  { id: "health", title: "Health check", lead: "Answer for yourself as things are now. This does not replace a doctor." },
];

/** Checks one step. Empty answers are allowed; impossible ones are not. */
export function validate(step: StepId, a: Answers): Errors {
  const errors: Errors = {};
  const range = (key: "age" | "heightCm" | "weightKg" | "waistCm" | "sleepHours" | "steps" | "budgetPerDay" | "commuteMinutes", low: number, high: number, message: string) => {
    const value = a[key];
    if (value !== undefined && (value < low || value > high)) errors[key] = message;
  };
  if (step === "body") {
    range("age", 10, 100, "Enter your age in years, between 10 and 100.");
    range("heightCm", 120, 220, "Enter your height in centimetres, between 120 and 220.");
    range("weightKg", 30, 250, "Enter your weight in kilograms, between 30 and 250.");
    range("waistCm", 45, 180, "Enter your waist in centimetres, between 45 and 180. One inch is 2.5 cm.");
  }
  if (step === "food") range("budgetPerDay", 30, 5000, "Enter rupees a day, between 30 and 5,000.");
  if (step === "day") {
    range("commuteMinutes", 0, 240, "Enter minutes one way, between 0 and 240.");
    range("sleepHours", 3, 12, "Enter hours of sleep, between 3 and 12.");
    range("steps", 0, 40000, "Enter steps a day, between 0 and 40,000.");
  }
  return errors;
}

const yesNo = [
  { value: "yes" as const, label: "Yes" },
  { value: "no" as const, label: "No" },
];

const asChoice = (value: boolean | undefined) => (value === undefined ? undefined : value ? "yes" : "no");

function BodyStep({ answers, errors, set }: StepProps) {
  return (
    <div className="space-y-7">
      <ChoiceField
        name="sex"
        legend="Sex"
        hint="Used only for the energy equation and nutrient targets."
        columns={2}
        options={[
          { value: "male", label: "Male" },
          { value: "female", label: "Female" },
        ]}
        value={answers.sex}
        onValue={(v) => {
          set("sex", v);
          if (v === "male") set("pregnant", undefined);
        }}
      />
      {answers.sex === "female" && (
        <ChoiceField name="pregnant" legend="Are you pregnant or breastfeeding?" columns={2} options={yesNo} value={asChoice(answers.pregnant)} onValue={(v) => set("pregnant", v === "yes")} />
      )}
      <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
        <NumberField id="age" label="Age" unit="years" value={answers.age} onValue={(v) => set("age", v)} error={errors.age} />
        <NumberField id="heightCm" label="Height" unit="cm" value={answers.heightCm} onValue={(v) => set("heightCm", v)} error={errors.heightCm} />
        <NumberField id="weightKg" label="Weight" unit="kg" step={0.1} value={answers.weightKg} onValue={(v) => set("weightKg", v)} error={errors.weightKg} />
        <NumberField
          id="waistCm"
          label="Waist"
          unit="cm"
          step={0.5}
          value={answers.waistCm}
          onValue={(v) => set("waistCm", v)}
          error={errors.waistCm}
        />
      </div>
      <p className="text-sm text-ink-soft">
        Measure the waist midway between your lowest rib and the top of the hip bone, standing, after breathing out normally.
      </p>
      <ChoiceField
        name="goal"
        legend="What do you want most from the next few months?"
        options={[
          { value: "balanced", label: "Get stronger and healthier at about my present weight" },
          { value: "gain", label: "Gain muscle, and accept a slow rise in weight" },
          { value: "lose", label: "Lose some fat while keeping muscle" },
        ]}
        value={answers.goal}
        onValue={(v) => set("goal", v)}
      />
    </div>
  );
}

const ALLERGENS: { id: Allergen; label: string }[] = [
  { id: "peanut", label: "Peanut" },
  { id: "treenut", label: "Tree nuts" },
  { id: "sesame", label: "Sesame (til)" },
  { id: "gluten", label: "Wheat or gluten" },
  { id: "egg", label: "Egg" },
  { id: "dairy", label: "Milk protein" },
  { id: "soy", label: "Soy" },
];

function FoodStep({ answers, errors, set }: StepProps) {
  const allergies = answers.allergies ?? [];
  const toggle = (id: Allergen, on: boolean) => set("allergies", on ? [...allergies, id] : allergies.filter((a) => a !== id));
  return (
    <div className="space-y-7">
      <ChoiceField name="eggs" legend="Do you eat eggs?" columns={2} options={yesNo} value={asChoice(answers.eggs)} onValue={(v) => set("eggs", v === "yes")} />
      <ChoiceField name="dairy" legend="Do you eat curd, milk or paneer?" columns={2} options={yesNo} value={asChoice(answers.dairy)} onValue={(v) => set("dairy", v === "yes")} />
      <ChoiceField name="soy" legend="Do you eat soy chunks or tofu?" columns={2} options={yesNo} value={asChoice(answers.soy)} onValue={(v) => set("soy", v === "yes")} />
      <ChoiceField name="whey" legend="Do you use whey protein?" columns={2} options={yesNo} value={asChoice(answers.whey)} onValue={(v) => set("whey", v === "yes")} />
      <fieldset>
        <legend className="font-medium">Allergies</legend>
        <div className="mt-1 grid sm:grid-cols-2">
          {ALLERGENS.map((a) => (
            <CheckField key={a.id} id={`allergy-${a.id}`} label={a.label} checked={allergies.includes(a.id)} onChecked={(on) => toggle(a.id, on)} />
          ))}
          <CheckField id="allergy-none" label="No allergies that I know of" checked={answers.allergies !== undefined && allergies.length === 0} onChecked={(on) => set("allergies", on ? [] : undefined)} />
        </div>
      </fieldset>
      <ChoiceField
        name="gutSymptoms"
        legend="Do pulses or vegetables often leave you bloated or in pain?"
        columns={2}
        options={yesNo}
        value={asChoice(answers.gutSymptoms)}
        onValue={(v) => set("gutSymptoms", v === "yes")}
      />
      <ChoiceField
        name="reflux"
        legend="Do you get acid reflux or heartburn?"
        columns={2}
        options={yesNo}
        value={asChoice(answers.reflux)}
        onValue={(v) => set("reflux", v === "yes")}
      />
      <ChoiceField
        name="teaWithMeals"
        legend="Do you usually drink tea or coffee with meals?"
        columns={2}
        options={yesNo}
        value={asChoice(answers.teaWithMeals)}
        onValue={(v) => set("teaWithMeals", v === "yes")}
      />
      <NumberField
        id="budgetPerDay"
        label="Food budget"
        hint="Optional. The Nutrition page compares it with the week's cost."
        unit="₹ a day"
        value={answers.budgetPerDay}
        onValue={(v) => set("budgetPerDay", v)}
        error={errors.budgetPerDay}
        className="pr-20"
        wrapperClass="max-w-xs"
      />
    </div>
  );
}

function DayStep({ answers, errors, set }: StepProps) {
  return (
    <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
      <SelectField id="city" label="City" hint="Sets sunrise and sunset." value={answers.city ?? "mumbai"} onChange={(e) => set("city", e.target.value as Answers["city"])}>
        {CITIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>
      <TimeField id="wake" label="Usual waking time" hint="On a working day." value={answers.wake} onValue={(v) => set("wake", v)} />
      <TimeField id="workStart" label="Work starts" value={answers.workStart} onValue={(v) => set("workStart", v)} />
      <TimeField id="workEnd" label="Work ends" value={answers.workEnd} onValue={(v) => set("workEnd", v)} />
      <NumberField id="commuteMinutes" label="Travel to work" hint="One way, door to door." unit="min" step={5} value={answers.commuteMinutes} onValue={(v) => set("commuteMinutes", v)} error={errors.commuteMinutes} />
      <TimeField id="trainAt" label="Best time to train" value={answers.trainAt} onValue={(v) => set("trainAt", v)} />
      <NumberField id="sleepHours" label="Sleep on a usual night" unit="hours" step={0.5} value={answers.sleepHours} onValue={(v) => set("sleepHours", v)} error={errors.sleepHours} />
      <NumberField
        id="steps"
        label="Steps on a usual day"
        hint="From your phone, averaged over a week."
        unit="steps"
        step={500}
        value={answers.steps}
        onValue={(v) => set("steps", v)}
        error={errors.steps}
      />
    </div>
  );
}

function TrainingStep({ answers, set }: StepProps) {
  return (
    <div className="space-y-7">
      <ChoiceField
        name="experience"
        legend="Strength training so far"
        options={[
          { value: "none", label: "New to it, or not in the last year" },
          { value: "some", label: "On and off in the last year" },
          { value: "regular", label: "At least twice a week for six months or more" },
        ]}
        value={answers.experience}
        onValue={(v) => set("experience", v)}
      />
      <ChoiceField
        name="equipment"
        legend="What can you train with?"
        columns={3}
        options={[
          { value: "gym", label: "A gym", hint: "Machines and free weights" },
          { value: "dumbbells", label: "Dumbbells at home", hint: "And a chair or bench" },
          { value: "bodyweight", label: "Body weight", hint: "A bar or band, and a backpack" },
        ]}
        value={answers.equipment}
        onValue={(v) => set("equipment", v)}
      />
      <ChoiceField
        name="daysPerWeek"
        legend="Strength days a week you can keep up"
        columns={3}
        options={[
          { value: "2", label: "Two" },
          { value: "3", label: "Three" },
          { value: "4", label: "Four" },
        ]}
        value={answers.daysPerWeek ? (String(answers.daysPerWeek) as "2" | "3" | "4") : undefined}
        onValue={(v) => set("daysPerWeek", Number(v) as 2 | 3 | 4)}
      />
    </div>
  );
}

function HealthStep({ answers, set }: StepProps) {
  const yes = answers.screening ?? [];
  const none = answers.screening !== undefined && yes.length === 0;
  return (
    <fieldset>
      <legend className="font-medium">Tick everything that is true for you</legend>
      <div className="mt-2 divide-y divide-line border-y border-line">
        {SCREENING.map((q) => (
          <div key={q.id} className="py-1.5">
            <CheckField
              id={`screen-${q.id}`}
              label={q.label}
              checked={yes.includes(q.id)}
              onChecked={(on) => set("screening", on ? [...yes, q.id] : yes.filter((id) => id !== q.id))}
            />
            {yes.includes(q.id) && <p className="mb-2 ml-8 rounded-md bg-terracotta-soft px-3.5 py-2.5 text-sm">{q.advice}</p>}
          </div>
        ))}
        <div className="py-1.5">
          <CheckField id="screen-none" label="None of these" checked={none} onChecked={(on) => set("screening", on ? [] : undefined)} />
        </div>
      </div>
    </fieldset>
  );
}

export const STEP_FORMS: Record<StepId, (props: StepProps) => React.ReactNode> = {
  body: BodyStep,
  food: FoodStep,
  day: DayStep,
  training: TrainingStep,
  health: HealthStep,
};
