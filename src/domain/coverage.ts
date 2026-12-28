import { EXERCISE_BY_SLUG } from "@/data/exercises";
import { metricsFor } from "@/data/metrics";
import { MUSCLES } from "@/data/muscles";
import type { EvolveState } from "@/models/log";
import type { MuscleId } from "@/models/training";
import { addDays } from "./time";

export type Exposure = "none" | "limited" | "recorded";

/** Lower end of the weekly sets a new lifter starts with (claim t-volume). Below it, exposure is called limited. */
export const LIMITED_BELOW = 4;

export interface Coverage {
  exposure: Exposure;
  /** Sets in the last seven days with this as a main muscle, and as a helper. */
  direct: number;
  indirect: number;
  /** Direct sets plus half the indirect ones. */
  weighted: number;
  /** Last day with a recorded set, main or helper. */
  last: string | null;
  /** Newest soreness note, whatever its value. */
  recovery: { date: string; soreness: number; note?: string } | null;
  /** Tape measurements the person has entered that follow this muscle. */
  measured: number;
}

/** What the records say about each muscle. It counts entries; it never judges how developed a muscle is. */
export function coverage(state: Pick<EvolveState, "sessions" | "muscleNotes" | "measurements">, today: string): Record<MuscleId, Coverage> {
  const from = addDays(today, -6);
  const result = Object.fromEntries(
    MUSCLES.map((m) => {
      const notes = state.muscleNotes.filter((n) => n.muscle === m.id && n.date <= today).sort((a, b) => b.date.localeCompare(a.date));
      const ids = metricsFor(m.id).map((x) => x.id);
      const start: Coverage = { exposure: "none", direct: 0, indirect: 0, weighted: 0, last: null, recovery: notes[0] ?? null, measured: state.measurements.filter((x) => ids.includes(x.metric)).length };
      return [m.id, start];
    }),
  ) as Record<MuscleId, Coverage>;

  for (const session of state.sessions) {
    if (session.date > today) continue;
    for (const [slug, sets] of Object.entries(session.sets)) {
      const exercise = EXERCISE_BY_SLUG[slug], count = sets.filter((s) => s.reps > 0).length;
      if (!exercise || count === 0) continue;
      for (const [role, muscles] of [["direct", exercise.primary], ["indirect", exercise.secondary]] as const) {
        for (const id of muscles) {
          const c = result[id];
          if (c.last === null || session.date > c.last) c.last = session.date;
          if (session.date >= from) c[role] += count;
        }
      }
    }
  }
  for (const c of Object.values(result)) {
    c.weighted = c.direct + c.indirect / 2;
    c.exposure = c.last === null ? "none" : c.weighted < LIMITED_BELOW ? "limited" : "recorded";
  }
  return result;
}

export const EXPOSURE_LABEL: Record<Exposure, string> = {
  none: "No training data",
  limited: "Limited training exposure",
  recorded: "Recorded training exposure",
};

/** Map colours. Also told apart by words and by lightness. */
export const EXPOSURE_COLOR: Record<Exposure, string> = { none: "#d9d2c3", limited: "#a9c4a4", recorded: "#2c6a4b" };
