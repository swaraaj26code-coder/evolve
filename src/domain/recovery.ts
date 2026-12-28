import type { DayLog, SessionLog } from "@/models/log";

export type Readiness = "no-check-in" | "as-planned" | "one-set-less" | "easy-day" | "lighter-week";

export interface ReadinessAdvice {
  level: Readiness;
  title: string;
  text: string;
}

function strained(log: DayLog | undefined): boolean {
  if (!log) return false;
  return (log.sleepHours ?? 8) < 6.5 || (log.energy ?? 3) <= 2 || (log.soreness ?? 1) >= 4;
}

/**
 * A plain rule, not a score. It uses only what was entered this morning and in the last week.
 * `recent` holds the last seven days before today, newest first.
 */
export function readiness(today: DayLog | undefined, recent: (DayLog | undefined)[]): ReadinessAdvice {
  const answered = today && (today.sleepHours !== undefined || today.energy !== undefined || today.soreness !== undefined);
  if (!answered) {
    return { level: "no-check-in", title: "Not checked in yet", text: "Three quick answers decide whether to train as planned, trim the session or rest." };
  }
  const hardDays = recent.filter(strained).length + (strained(today) ? 1 : 0);
  if ((today.sleepHours ?? 8) < 5) {
    return { level: "easy-day", title: "Make it an easy day", text: "Under five hours of sleep. Swap strength work for a relaxed walk and move the session to tomorrow." };
  }
  if (hardDays >= 4) {
    return { level: "lighter-week", title: "Take a lighter week", text: "Four or more strained days in the last eight. Halve the sets for a week, keep the weights, and protect sleep." };
  }
  if (strained(today)) {
    return { level: "one-set-less", title: "Train, with one set less", text: "Drop one set from each exercise and stop with three repetitions in reserve." };
  }
  return { level: "as-planned", title: "Train as planned", text: "Nothing you entered calls for a change." };
}

/** Session load: minutes multiplied by how hard it felt (1 to 10). */
export function sessionLoad(session: SessionLog): number | null {
  return session.effort && session.minutes ? session.effort * session.minutes : null;
}

export interface LoadWeek {
  start: string;
  load: number;
  sessions: number;
}

export type StallReason = "none" | "sleep" | "food" | "volume" | "patience";
