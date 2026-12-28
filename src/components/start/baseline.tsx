"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { StatusMark } from "@/components/evidence/status-mark";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { Alert, Loading } from "@/components/ui/states";
import { SCREENING } from "@/data/screening";
import { missingItems, resolveProfile } from "@/domain/resolve";
import { buildPlan } from "@/domain/plan";
import { isoDate } from "@/domain/time";
import type { AnswerKey, Answers } from "@/models/profile";
import { finishBaseline, saveAnswers } from "@/store/actions";
import { useEvolve } from "@/store/use-evolve";
import { STEP_FORMS, STEPS, validate, type Errors, type StepId } from "./steps";

type Place = StepId | "review";

export function Baseline() {
  const { ready, state } = useEvolve();
  if (!ready) return <Loading label="Loading your answers" lines={6} />;
  return <BaselineForm initial={state.answers} hasPressure={state.bloodPressure.length > 0} />;
}

function BaselineForm({ initial, hasPressure }: { initial: Answers; hasPressure: boolean }) {
  const router = useRouter();
  const wanted = useSearchParams().get("step");
  const start = STEPS.some((s) => s.id === wanted) ? (wanted as StepId) : "body";
  const [place, setPlace] = useState<Place>(start);
  const [answers, setAnswers] = useState<Answers>(initial);
  const [errors, setErrors] = useState<Errors>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [place]);

  const set = <K extends AnswerKey>(key: K, value: Answers[K] | undefined) => {
    setAnswers((a) => {
      const next = { ...a };
      if (value === undefined) delete next[key];
      else next[key] = value;
      return next;
    });
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const index = place === "review" ? STEPS.length : STEPS.findIndex((s) => s.id === place);

  const go = (to: number) => {
    if (place !== "review") {
      const found = validate(place, answers);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        document.getElementById(Object.keys(found)[0])?.focus();
        return;
      }
    }
    saveAnswers(answers);
    setPlace(to >= STEPS.length ? "review" : STEPS[Math.max(0, to)].id);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[13rem_minmax(0,38rem)]">
      <nav aria-label="Baseline steps">
        <p className="mb-3 text-sm text-ink-soft lg:hidden">
          Step {index + 1} of {STEPS.length + 1}
        </p>
        <ol className="flex gap-1.5 lg:block lg:space-y-1">
          {[...STEPS.map((s) => ({ id: s.id as Place, title: s.title })), { id: "review" as Place, title: "Review" }].map((step, i) => (
            <li key={step.id} className="flex-1">
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={step.id === place ? "step" : undefined}
                className={cx(
                  "w-full border-t-3 pt-2 text-left text-sm lg:border-t-0 lg:border-l-3 lg:py-2 lg:pl-3 lg:text-base",
                  step.id === place ? "border-forest font-semibold text-forest" : i < index ? "border-sage text-ink-soft" : "border-line text-ink-soft",
                )}
              >
                <span className="sr-only lg:not-sr-only">{step.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {place === "review" ? (
        <Review
          answers={answers}
          hasPressure={hasPressure}
          heading={heading}
          onBack={() => go(STEPS.length - 1)}
          onFinish={() => {
            finishBaseline(answers, isoDate(new Date()));
            router.push("/today");
          }}
        />
      ) : (
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            go(index + 1);
          }}
        >
          <h2 ref={heading} tabIndex={-1} className="type-title outline-none">
            {STEPS[index].title}
          </h2>
          <p className="mt-1.5 mb-7 text-ink-soft">{STEPS[index].lead}</p>
          {STEP_FORMS[place]({ answers, errors, set })}
          <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6">
            <Button type="submit">{index === STEPS.length - 1 ? "Review" : "Continue"}</Button>
            {index > 0 && (
              <Button look="secondary" onClick={() => go(index - 1)}>
                Back
              </Button>
            )}
          </div>
          <p className="mt-4 text-sm text-ink-faint">Your answers are saved in this browser each time you continue. They go to a server only if you are signed in to an account.</p>
        </form>
      )}
    </div>
  );
}

function Review({ answers, hasPressure, heading, onBack, onFinish }: { answers: Answers; hasPressure: boolean; heading: React.RefObject<HTMLHeadingElement | null>; onBack: () => void; onFinish: () => void }) {
  const profile = resolveProfile(answers);
  const plan = buildPlan(profile, 1);
  const missing = missingItems(answers, hasPressure);
  const flags = SCREENING.filter((q) => answers.screening?.includes(q.id));
  const wait = flags.some((q) => q.waitForDoctor);
  const minor = answers.age !== undefined && answers.age < 18;
  const gentle = answers.screening?.includes("eating") ?? false;
  const given = Object.values(answers).filter((v) => v !== undefined).length;
  const number = (n: number) => Math.round(n).toLocaleString("en-IN");

  return (
    <div>
      <h2 ref={heading} tabIndex={-1} className="type-title outline-none">
        What the plan starts from
      </h2>

      {(wait || minor || answers.pregnant) && (
        <div className="mt-5">
          <Alert title={wait ? "See a doctor before you start training" : "This plan is not designed for you as it stands"}>
            {wait && <p>You can still use the food, sleep and walking parts. Leave the strength sessions until a doctor has said yes.</p>}
            {minor && <p>Evolve is built for adults. If you are under 18, please plan training and food with a parent and a doctor or coach.</p>}
            {answers.pregnant && <p>Energy, nutrient and exercise needs change in pregnancy and breastfeeding. Please plan them with your obstetrician.</p>}
          </Alert>
        </div>
      )}

      <dl className="mt-6 border-t border-line">
        {!gentle && (
          <Line label="Energy to hold your weight" status="estimated" value={`${number(plan.energy.maintenance.low)} to ${number(plan.energy.maintenance.high)} kcal a day`} note={plan.energy.sexKnown ? "An equation can miss by a tenth either way. Your weight trend will correct it." : "The range covers both sexes, because sex was not given."} />
        )}
        <Line label="Protein" status="estimated" value={`${number(plan.macros.protein.mid)} g a day`} note={`${plan.macros.proteinPerKg.mid.toFixed(1)} g for each kg of body weight`} />
        <Line label="Strength" status="verified" value={`${profile.daysPerWeek.value} days a week`} note={`Starting with ${plan.phase.setsMain} sets of each main exercise`} />
        <Line label="Answers given" status="verified" value={`${given}`} note={missing.length ? `${missing.length} still missing` : "Nothing important is missing"} />
      </dl>

      {missing.length > 0 && (
        <>
          <h3 className="type-subheading mt-8">What each missing answer would change</h3>
          <ul className="mt-2 border-t border-line">
            {missing.map((m) => (
              <li key={m.key} className="border-b border-line py-2.5">
                <StatusMark status="missing" className="mr-1.5" />
                <span className="font-medium">{m.label}.</span> <span className="text-ink-soft">{m.changes}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {flags.length > 0 && (
        <>
          <h3 className="type-subheading mt-8">From the health check</h3>
          <ul className="mt-2 space-y-2">
            {flags.map((q) => (
              <li key={q.id} className="rounded-md bg-terracotta-soft px-4 py-3">
                {q.advice}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-10 flex flex-wrap gap-3 border-t border-line pt-6">
        <Button onClick={onFinish}>Open today&rsquo;s plan</Button>
        <Button look="secondary" onClick={onBack}>
          Back
        </Button>
      </div>
    </div>
  );
}

function Line({ label, value, note, status }: { label: string; value: string; note: string; status: "estimated" | "verified" }) {
  return (
    <div className="grid gap-x-6 border-b border-line py-3.5 sm:grid-cols-[13rem_1fr]">
      <dt className="text-ink-soft">{label}</dt>
      <dd>
        <p className="font-semibold">
          {value} <StatusMark status={status} className="ml-1" />
        </p>
        <p className="text-sm text-ink-soft">{note}</p>
      </dd>
    </div>
  );
}
