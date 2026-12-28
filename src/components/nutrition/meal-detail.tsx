"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { StatusMark } from "@/components/evidence/status-mark";
import { Loading } from "@/components/ui/states";
import { FOOD_BY_ID } from "@/data/foods";
import { MEALS, WEEK_MENU } from "@/data/meals";
import { PROTEIN_PARTS } from "@/data/protein-parts";
import { acceptedSources, composeMeal, describePart, nutritionOf } from "@/domain/food";
import { WEEKDAYS } from "@/domain/time";
import { NUTRIENT_UNIT, type NutrientKey } from "@/models/food";
import { usePlan } from "@/store/use-plan";

const MICRO: [NutrientKey, string][] = [["fe", "Iron"], ["ca", "Calcium"], ["zn", "Zinc"], ["mg", "Magnesium"], ["k", "Potassium"], ["vitA", "Vitamin A"], ["vitC", "Vitamin C, before cooking"], ["folate", "Folate"], ["b12", "Vitamin B12"], ["ala", "Plant omega-3 (ALA)"]];

export function MealDetail({ id }: { id: string }) {
  const view = usePlan();
  const query = Number(useSearchParams().get("day"));
  if (!view) return <Loading lines={8} />;
  const meal = MEALS.find((m) => m.id === id)!;
  const planned = WEEK_MENU.findIndex((d) => d[meal.slot] === id);
  const day = Number.isInteger(query) && WEEK_MENU[query]?.[meal.slot] === id ? query : planned;
  const c = composeMeal(id, day, view.profile, view.plan.portion);
  const v = c.nutrition;
  const numbers = !view.gentle && !view.state.hideCalories;
  const others = meal.part === "none" ? [] : acceptedSources(view.profile).filter((s) => s !== c.part?.source);
  const f = (x: number) => (x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-IN"));
  return (
    <div className="grid gap-x-14 gap-y-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
      <section>
        <h2 className="type-heading">Ingredients</h2>
        <p className="mt-1 text-sm text-ink-soft">Your portion on {WEEKDAYS[day]}. Raw, trimmed weights. Cooked weights are kitchen estimates.</p>
        <table className="mt-4 w-full text-left">
          <thead className="text-sm text-ink-soft"><tr><th className="pb-2 font-normal">Food</th><th className="pb-2 text-right font-normal">Raw</th><th className="pb-2 text-right font-normal">Cooked</th></tr></thead>
          <tbody>
            {[...c.items, ...(c.part?.items ?? [])].map(([food, g], i) => {
              const x = FOOD_BY_ID[food];
              return <tr key={food + i} className="border-t border-line"><th scope="row" className="py-2 font-normal">{x.name} <span lang="mr" className="ml-1.5 text-sm text-ink-soft">{x.mr}</span></th><td className="type-data text-right">{g} {food === "milk" ? "ml" : "g"}</td><td className="type-data text-right text-ink-soft">{x.yield === 1 ? "" : `about ${Math.round((g * x.yield) / 5) * 5} g`}</td></tr>;
            })}
          </tbody>
        </table>
        {c.swaps.length > 0 && <p className="mt-3 text-sm">Changed for your allergies: {c.swaps.join(", ").toLowerCase()}.</p>}
        {others.length > 0 && meal.part !== "none" && (
          <p className="mt-4 text-sm"><span className="font-medium">Same protein, other source:</span> {others.map((s) => { const items = PROTEIN_PARTS[meal.part as "small"][s]; return `${describePart(items)} (${Math.round(nutritionOf(items).protein)} g)`; }).join("; ")}.</p>
        )}
      </section>
      <aside>
        <h2 className="type-heading">What it gives you</h2>
        <dl className="mt-4 border-t border-line text-sm">
          {numbers && <N k="Energy" v={`${f(v.kcal)} kcal`} />}
          <N k="Protein" v={`${f(v.protein)} g`} /><N k="Carbohydrate" v={`${f(v.carb)} g`} /><N k="Fat" v={`${f(v.fat)} g`} /><N k="Fibre" v={`${f(v.fibre)} g`} />
          {MICRO.map(([k, name]) => <N key={k} k={name} v={`${f(v[k])} ${NUTRIENT_UNIT[k]}`} />)}
        </dl>
        <p className="mt-3 text-sm text-ink-soft"><StatusMark status="estimated" text label="Estimated" /> from food tables. Real foods vary by a tenth or more. <Link className="link" href="/research#food-data">Sources</Link></p>
      </aside>
    </div>
  );
}

function N({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between border-b border-line py-1.5"><dt>{k}</dt><dd className="type-data">{v}</dd></div>;
}
