export interface Phase {
  id: "foundation" | "strength" | "hypertrophy" | "conditioning" | "consolidation";
  name: string;
  fromWeek: number;
  toWeek: number;
  setsMain: number;
  setsSupport: number;
  /** Repetitions left in reserve at the end of a set. */
  rir: number;
  aerobicMinutes: number;
  steps: number;
  aim: string;
  /** What to have in place before moving on. */
  move: string[];
}

/** One year in five phases. Moving on depends on the checks, not on the date. */
export const PHASES: Phase[] = [
  { id: "foundation", name: "Foundation", fromWeek: 1, toWeek: 8, setsMain: 2, setsSupport: 1, rir: 3, aerobicMinutes: 75, steps: 6000,
    aim: "Learn the movements, make the week a habit and collect your starting measurements.",
    move: ["Every movement feels controlled", "At least 6 of 8 planned sessions in the last month", "Waist and a week of blood pressure readings recorded"] },
  { id: "strength", name: "Strength", fromWeek: 9, toWeek: 20, setsMain: 3, setsSupport: 1, rir: 2, aerobicMinutes: 90, steps: 7000,
    aim: "Handle heavier weights in the lower half of each repetition range, with full rests.",
    move: ["Most lifts are up on where they started", "No joint pain that lasts", "Sleep averages 7 hours"] },
  { id: "hypertrophy", name: "Hypertrophy", fromWeek: 21, toWeek: 36, setsMain: 3, setsSupport: 2, rir: 2, aerobicMinutes: 120, steps: 8000,
    aim: "Give each main muscle 8 to 14 hard sets a week across the whole repetition range.",
    move: ["Soreness is gone within two or three days", "Your records show steady sets for each main muscle", "Weekly walking or cardio reaches 120 minutes"] },
  { id: "conditioning", name: "Conditioning", fromWeek: 37, toWeek: 46, setsMain: 3, setsSupport: 1, rir: 2, aerobicMinutes: 150, steps: 8000,
    aim: "Hold your strength with a little less lifting and take cardio to 150 minutes a week.",
    move: ["You recover well on most mornings", "Resting heart rate, blood pressure and waist are steady or better"] },
  { id: "consolidation", name: "Consolidation", fromWeek: 47, toWeek: 52, setsMain: 2, setsSupport: 2, rir: 3, aerobicMinutes: 150, steps: 8000,
    aim: "Keep what you built with less work, then choose next year's goal.",
    move: ["Repeat the starting measurements and compare them with your own records"] },
];
