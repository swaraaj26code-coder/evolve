import type { SessionLog, SetLog } from "@/models/log";
import { addDays, weekdayIndex } from "./time";

/** Epley estimate of a one-repetition maximum. Null above 12 repetitions or without weight, where it is unreliable. */
export function estimatedMax({ kg, reps }: SetLog): number | null {
  if (kg <= 0 || reps < 1 || reps > 12) return null;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

export interface ExercisePoint {
  date: string;
  sets: SetLog[];
  /** Heaviest set, and the most repetitions done with it. */
  topKg: number;
  topReps: number;
  max: number | null;
}

/** Every day an exercise was logged, oldest first. */
export function exerciseHistory(sessions: SessionLog[], slug: string): ExercisePoint[] {
  return sessions
    .filter((s) => s.sets[slug]?.some((x) => x.reps > 0))
    .map(({ date, sets }) => {
      const list = sets[slug].filter((x) => x.reps > 0), topKg = Math.max(...list.map((x) => x.kg));
      const maxes = list.map(estimatedMax).filter((x): x is number => x !== null);
      return { date, sets: list, topKg, topReps: Math.max(...list.filter((x) => x.kg === topKg).map((x) => x.reps)), max: maxes.length ? Math.max(...maxes) : null };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export interface Checkpoint {
  week: number;
  start: string;
  sessions: number;
  sets: number;
  /** Mean of the nights entered, or null. */
  sleep: number | null;
  /** Mean morning energy, or null. */
  energy: number | null;
}

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

/** One row for each programme week so far, from records only. */
export function checkpoints(state: { sessions: SessionLog[]; days: Record<string, { sleepHours?: number; energy?: number }>; startedOn: string | null }, today: string): Checkpoint[] {
  if (!state.startedOn || state.startedOn > today) return [];
  const rows: Checkpoint[] = [];
  for (let week = 1, start = state.startedOn; start <= today; week++, start = addDays(start, 7)) {
    const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    const done = state.sessions.filter((s) => dates.includes(s.date) && worked(s));
    rows.push({
      week, start, sessions: done.length,
      sets: done.reduce((n, s) => n + Object.values(s.sets).flat().length, 0),
      sleep: mean(dates.flatMap((d) => state.days[d]?.sleepHours ?? [])),
      energy: mean(dates.flatMap((d) => state.days[d]?.energy ?? [])),
    });
  }
  return rows;
}

/** A session counts once a set is logged or it is marked finished. */
export const worked = (s: SessionLog) => s.effort !== undefined || s.minutes !== undefined || Object.values(s.sets).some((x) => x.length > 0);

/** Sessions recorded in the calendar week of a date. */
export function sessionsThisWeek(sessions: SessionLog[], today: string): number {
  const monday = addDays(today, -weekdayIndex(today));
  return sessions.filter((s) => s.date >= monday && s.date <= today && worked(s)).length;
}

export interface Best { slug: string; date: string; kg: number; reps: number; previous: number }

/** Records beaten in the last `days` days: a heavier top set than any earlier day. */
export function newBests(sessions: SessionLog[], today: string, days = 28): Best[] {
  const slugs = new Set(sessions.flatMap((s) => Object.keys(s.sets))), from = addDays(today, -days), found: Best[] = [];
  for (const slug of slugs) {
    const history = exerciseHistory(sessions, slug);
    for (let i = history.length - 1; i > 0 && history[i].date >= from; i--) {
      const previous = Math.max(...history.slice(0, i).map((h) => h.topKg));
      if (history[i].topKg > previous) { found.push({ slug, date: history[i].date, kg: history[i].topKg, reps: history[i].topReps, previous }); break; }
    }
  }
  return found.sort((a, b) => b.date.localeCompare(a.date));
}
