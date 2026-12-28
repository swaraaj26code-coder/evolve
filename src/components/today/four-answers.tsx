"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { MUSCLES } from "@/data/muscles";
import { coverage } from "@/domain/coverage";
import { eatenOn } from "@/domain/meal-builder";
import { newBests, sessionsThisWeek } from "@/domain/progress";
import { readiness } from "@/domain/recovery";
import { addDays, shortDate, weekdayIndex } from "@/domain/time";
import { sessionMinutes } from "@/domain/training";
import type { PlanView } from "@/store/use-plan";

/** The four questions the day starts with, each answered from the plan and the person's own records. */
export function FourAnswers({ view }: { view: PlanView }) {
  const { state, plan, today, profile } = view, weekday = weekdayIndex(today), day = plan.week[weekday];
  const eaten = eatenOn(state, plan, today, weekday), numbers = !view.gentle && !state.hideCalories, target = Math.round(plan.macros.protein.mid);
  const check = readiness(state.days[today], Array.from({ length: 7 }, (_, i) => state.days[addDays(today, -1 - i)]));
  const cover = Object.values(coverage(state, today)), trained = cover.filter((c) => c.direct + c.indirect > 0).length;
  const count = sessionsThisWeek(state.sessions, today), best = newBests(state.sessions, today)[0];
  const latest = state.measurements.toSorted((a, b) => b.date.localeCompare(a.date))[0]?.date;

  const answers: { question: string; answer: ReactNode; more: ReactNode; links: [string, string][] }[] = [
    {
      question: "What should I train?",
      answer: day.session ? day.session.name : day.kind === "aerobic" ? "A brisk walk" : "Rest",
      more: day.session ? `${day.session.exercises.length} exercises, about ${sessionMinutes(day.session)} minutes.` : "No strength session is planned today.",
      links: [day.session ? ["Open the session", `/training/session/${day.session.id}`] : ["See the training week", "/training"]],
    },
    {
      question: "What should I eat?",
      answer: eaten.count ? `${Math.round(eaten.nutrition.protein)} of ${target} g protein` : `${target} g protein`,
      more: eaten.count ? `${eaten.count} meal${eaten.count === 1 ? "" : "s"} recorded today${numbers ? `, ${Math.round(eaten.nutrition.kcal).toLocaleString("en-IN")} of about ${plan.energy.target.toLocaleString("en-IN")} kcal` : ""}.` : "Nothing recorded yet. Tick a meal below, or add another in the food lab.",
      links: [["Today's meals", "/nutrition"], ["Food lab", "/nutrition/lab"]],
    },
    {
      question: "Am I recovering?",
      answer: check.level === "no-check-in" ? "Not known yet" : check.title,
      more: check.level === "no-check-in" ? "Fill in the morning check-in to answer this." : check.text,
      links: [["Recovery", "/recovery"]],
    },
    {
      question: "How am I progressing?",
      answer: `${count} of ${profile.daysPerWeek.value} sessions this week`,
      more: `${trained} of ${MUSCLES.length} muscle groups have sets recorded in the last seven days.${best ? ` Newest best: ${EXERCISE_BY_SLUG[best.slug].name}, ${best.kg} kg on ${shortDate(best.date)}.` : ""}${latest && !view.gentle ? ` Last body or lab entry: ${shortDate(latest)}.` : ""}`,
      links: [["Journey", "/roadmap"], ["Body coverage", "/body"]],
    },
  ];

  return (
    <section aria-label="Today in four answers" className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
      {answers.map((a) => (
        <div key={a.question} className="flex flex-col border-t-2 border-forest pt-3">
          <h2 className="text-sm text-ink-soft">{a.question}</h2>
          <p className="type-heading mt-1">{a.answer}</p>
          <p className="mt-1 mb-2 text-sm text-ink-soft">{a.more}</p>
          <p className="mt-auto flex flex-wrap gap-x-5 text-sm">{a.links.map(([text, href]) => <Link key={href} href={href} className="link inline-flex min-h-10 items-center font-medium">{text}</Link>)}</p>
        </div>
      ))}
    </section>
  );
}
