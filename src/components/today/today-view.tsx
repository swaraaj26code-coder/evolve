"use client";

import Link from "next/link";
import { Figure } from "@/components/evidence/figure";
import { ButtonLink } from "@/components/ui/button";
import { buildDay, dayTimes } from "@/domain/schedule";
import { missingItems } from "@/domain/resolve";
import { longDate, toClock, weekdayIndex } from "@/domain/time";
import { sessionMinutes } from "@/domain/training";
import { CITY_BY_ID } from "@/data/cities";
import { useNow, usePlan, type PlanView } from "@/store/use-plan";
import { CheckIn } from "./check-in";
import { DayCurve } from "./day-curve";
import { DayList } from "./day-list";
import { FourAnswers } from "./four-answers";
import { HealthStrip } from "./health-strip";
import { TodaySkeleton } from "./today-skeleton";
import { Unknowns } from "./unknowns";
import { WeekStrip } from "./week-strip";

function opening(view: PlanView, weekday: number): string {
  const day = view.plan.week[weekday];
  if (day.session) return `${day.session.name} today.`;
  if (day.kind === "aerobic") return "A brisk walk today.";
  return "Rest today.";
}

export function TodayView() {
  const view = usePlan();
  const now = useNow();
  if (!view || !now) return <TodaySkeleton />;

  const { profile, plan, state, today } = view;
  const weekday = weekdayIndex(today);
  const minutes = now.getHours() * 60 + now.getMinutes();
  const events = buildDay(profile, plan, weekday);
  const session = plan.week[weekday].session;
  const times = dayTimes(profile, session ? sessionMinutes(session) : 45);
  const missing = missingItems(state.answers, state.bloodPressure.length > 0).length;
  const gaps = [["age", profile.age], ["weight", profile.weightKg], ["height", profile.heightCm]].flatMap(([name, r]) => (typeof r === "object" && r.origin !== "given" ? [name as string] : []));
  const assumed = gaps.length ? `${gaps.join(" and ").replace(/ and (?=.* and )/, ", ")} ${gaps.length > 1 ? "are" : "is"}` : null;
  const energyLabel = assumed ? "Estimated for a reference Indian adult, not for you" : plan.energy.sexKnown ? "Estimated from your weight, height, age and steps" : "Estimated. Sex is not given, so this is the middle of two equations";

  const proteinLabel = profile.weightKg.origin === "given" ? "Estimated from your weight" : energyLabel;

  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <p className="text-ink-soft">
          {longDate(today)}, {CITY_BY_ID[profile.city.value].name}
        </p>
        <nav aria-label="Schedule view" className="flex gap-5 text-sm">
          <span aria-current="page" className="font-semibold">
            Day
          </span>
          <Link href="/week" className="link">
            Week
          </Link>
        </nav>
      </div>

      <h1 className="type-display mt-4 max-w-[50rem]">
        {opening(view, weekday)}{" "}
        {view.gentle || state.hideCalories ? (
          <>
            Aim for <Figure status="estimated" label={proteinLabel}>{Math.round(plan.macros.protein.mid)} g of protein</Figure>, and be in bed by {toClock(times.bed)}.
          </>
        ) : (
          <>
            Eat about <Figure status="estimated" label={energyLabel}>{plan.energy.target.toLocaleString("en-IN")} kcal</Figure> with{" "}
            <Figure status="estimated" label={proteinLabel}>{Math.round(plan.macros.protein.mid)} g of protein</Figure>, and be in bed by {toClock(times.bed)}.
          </>
        )}
      </h1>

      {!state.baselineDone && (
        <div className="mt-6 flex max-w-[50rem] flex-wrap items-center gap-x-8 gap-y-4">
          <p className="max-w-[34rem] text-ink-soft">
            {assumed ? `Your ${assumed} not entered, so these numbers are for a reference Indian adult and not for you. ` : ""}{missing} answers are still missing, and each one makes the plan more yours.
          </p>
          <ButtonLink href="/start">Complete the baseline</ButtonLink>
        </div>
      )}

      <div className="mt-10">
        <FourAnswers view={view} />
      </div>

      <div className="mt-12">
        <DayCurve city={profile.city.value} date={today} now={minutes} events={events} wake={times.wake} bed={times.bed} />
      </div>

      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-x-14 gap-y-12 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
        <div className="space-y-12">
          <section aria-labelledby="day-title">
            <h2 id="day-title" className="type-heading mb-3">
              Your day
            </h2>
            <DayList events={events} done={state.days[today]?.done ?? []} date={today} now={minutes} hideCalories={view.gentle || state.hideCalories} />
          </section>
          <section aria-labelledby="week-title">
            <h2 id="week-title" className="type-heading mb-4">
              This week
            </h2>
            <WeekStrip plan={plan} days={state.days} today={today} startedOn={state.startedOn} />
          </section>
        </div>
        <div className="space-y-12">
          <CheckIn days={state.days} today={today} askWeight={!view.gentle} />
          <Unknowns state={state} />
        </div>
      </div>

      <section aria-labelledby="health-title" className="mt-16">
        <h2 id="health-title" className="type-heading mb-4">
          Health measures
        </h2>
        <HealthStrip state={state} today={today} />
      </section>
    </>
  );
}
