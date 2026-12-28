"use client";

import { useMemo, useSyncExternalStore } from "react";
import { buildPlan, type Plan } from "@/domain/plan";
import { withSavedMeals } from "@/domain/meal-builder";
import { resolveProfile } from "@/domain/resolve";
import { daysBetween, isoDate } from "@/domain/time";
import type { EvolveState } from "@/models/log";
import type { Profile } from "@/models/profile";
import { useEvolve } from "./use-evolve";

/** The current minute, shared by every component that shows the time. Null while rendering on the server. */
let now: number | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  const next = Math.floor(Date.now() / 60_000);
  if (next !== now) {
    now = next;
    for (const l of listeners) l();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  timer ??= setInterval(tick, 10_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export function useNow(): Date | null {
  const minute = useSyncExternalStore(
    subscribe,
    () => (now ??= Math.floor(Date.now() / 60_000)),
    () => null,
  );
  return useMemo(() => (minute === null ? null : new Date(minute * 60_000)), [minute]);
}

export interface PlanView {
  ready: boolean;
  state: EvolveState;
  profile: Profile;
  plan: Plan;
  today: string;
  /** Week of the programme, counting from 1. */
  weekNumber: number;
  /** An eating disorder was reported: no calorie, weight or waist numbers anywhere. */
  gentle: boolean;
}

/** Everything a page needs about the person's plan. `ready` is false until saved answers are read. */
export function usePlan(): PlanView | null {
  const { state, ready } = useEvolve();
  const date = useNow();
  const today = date ? isoDate(date) : null;
  const { answers, startedOn } = state;

  return useMemo(() => {
    if (!ready || !today) return null;
    const profile = resolveProfile(answers);
    const weekNumber = startedOn ? Math.max(1, Math.floor(daysBetween(startedOn, today) / 7) + 1) : 1;
    return { ready, state, profile, plan: withSavedMeals(buildPlan(profile, weekNumber), state, today), today, weekNumber, gentle: answers.screening?.includes("eating") ?? false };
  }, [ready, state, answers, startedOn, today]);
}
