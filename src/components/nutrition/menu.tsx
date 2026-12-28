"use client";

import Link from "next/link";
import { useState } from "react";
import { Loading } from "@/components/ui/states";
import { Segmented } from "@/components/ui/segmented";
import { mealHref } from "@/domain/food";
import { weekdayIndex, WEEKDAYS } from "@/domain/time";
import { usePlan } from "@/store/use-plan";

export function Menu() {
  const view = usePlan();
  const [picked, setPicked] = useState<string | null>(null);
  if (!view) return <Loading lines={6} />;
  const day = Number(picked ?? weekdayIndex(view.today));
  const menu = view.plan.menu[day];
  const numbers = !view.gentle && !view.state.hideCalories;
  return (
    <>
      <Segmented label="Day" value={String(day)} onValue={setPicked} options={WEEKDAYS.map((d, i) => ({ value: String(i), label: d.slice(0, 3) }))} />
      <ul className="mt-5 border-t border-line">
        {menu.meals.map((meal) => (
          <li key={meal.slot} className="grid gap-x-6 gap-y-1 border-b border-line py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
            <p className="text-ink-soft capitalize">{meal.slot}</p>
            <div>
              <Link className="link font-medium" href={mealHref(meal, day)}>{meal.name}</Link>
              {meal.part && <p className="text-sm text-ink-soft">With {meal.part.label}</p>}
              {meal.swaps.length > 0 && <p className="text-sm text-terracotta">{meal.swaps.join(". ")}</p>}
            </div>
            <p className="type-data text-sm text-ink-soft sm:text-right">{Math.round(meal.nutrition.protein)} g protein{numbers && <span className="sm:block"><span className="sm:hidden">, </span>{Math.round(meal.nutrition.kcal)} kcal</span>}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-6 text-sm"><Link className="link" href="/week">Whole week</Link><Link className="link" href="/nutrition/shopping">Shopping list and cost</Link></p>
    </>
  );
}
