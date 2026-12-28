import type { EvolveState } from "@/models/log";

const KEY = "evolve.state.v1";

/** Nothing is known about a new person, so nothing is filled in. */
export const INITIAL_STATE: EvolveState = {
  version: 1,
  answers: {},
  baselineDone: false,
  startedOn: null,
  days: {},
  bloodPressure: [],
  waist: [],
  sessions: [],
  measurements: [],
  muscleNotes: [],
  meals: [],
  mealPlan: {},
  intake: [],
  prices: {},
  hideCalories: false,
  sample: false,
};

export type StorageHealth = "ok" | "unavailable" | "corrupt";

function isState(value: unknown): value is EvolveState {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<EvolveState>;
  return (
    v.version === 1 &&
    typeof v.answers === "object" &&
    v.answers !== null &&
    typeof v.days === "object" &&
    v.days !== null &&
    Array.isArray(v.bloodPressure) &&
    Array.isArray(v.sessions)
  );
}

export function parseState(text: string): EvolveState | null {
  try {
    const value: unknown = JSON.parse(text);
    return isState(value) ? { ...INITIAL_STATE, ...value } : null;
  } catch {
    return null;
  }
}

export function readState(): { state: EvolveState; health: StorageHealth } {
  try {
    const text = window.localStorage.getItem(KEY);
    if (text === null) return { state: INITIAL_STATE, health: "ok" };
    const state = parseState(text);
    return state ? { state, health: "ok" } : { state: INITIAL_STATE, health: "corrupt" };
  } catch {
    return { state: INITIAL_STATE, health: "unavailable" };
  }
}

export function writeState(state: EvolveState): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function onExternalChange(listener: () => void): () => void {
  const handler = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
