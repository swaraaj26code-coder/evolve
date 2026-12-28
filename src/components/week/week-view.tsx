"use client";

import Link from "next/link";
import { Loading } from "@/components/ui/states";
import { cx } from "@/components/ui/cx";
import { mealHref } from "@/domain/food";
import { dayName } from "@/domain/schedule";
import { sessionMinutes } from "@/domain/training";
import { shortDate, WEEKDAYS, weekOf } from "@/domain/time";
import { usePlan } from "@/store/use-plan";

export function WeekView() {
  const view = usePlan();
  if (!view) return <Loading label="Loading your week" lines={8} />;
  const { plan, today, state, gentle } = view;
  const dates = weekOf(today);
  return (
    <ol className="border-t border-line">
      {dates.map((date, i) => {
        const day = plan.week[i];
        const menu = plan.menu[i];
        return (
          <li key={date} className={cx("grid gap-x-8 gap-y-3 border-b border-line py-6 md:grid-cols-[9rem_14rem_minmax(0,1fr)]", date === today && "-mx-4 rounded-md bg-mint/60 px-4")}>
            <div>
              <h2 className="type-subheading">{WEEKDAYS[i]}</h2>
              <p className="text-sm text-ink-soft">
                {shortDate(date)}
                {date === today && ", today"}
              </p>
            </div>
            <div>
              {day.session ? (
                <Link className="link font-medium" href={`/training/session/${day.session.id}`}>
                  {day.session.name}
                </Link>
              ) : (
                <p className="font-medium">{dayName(day)}</p>
              )}
              <p className="text-sm text-ink-soft">{day.session ? `${day.session.focus}, about ${sessionMinutes(day.session)} minutes` : day.kind === "aerobic" ? "Outdoors, at a pace where you can talk" : "An easy walk if you like"}</p>
            </div>
            <div>
              <ul className="space-y-1">
                {menu.meals.map((meal) => (
                  <li key={meal.slot} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-2 text-sm">
                    <span className="text-ink-soft capitalize">{meal.slot}</span>
                    <Link className="link" href={mealHref(meal, i)}>
                      {meal.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="type-data mt-2 text-sm text-ink-soft">
                {Math.round(menu.nutrition.protein)} g protein
                {!gentle && !state.hideCalories && `, ${Math.round(menu.nutrition.kcal).toLocaleString("en-IN")} kcal`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
