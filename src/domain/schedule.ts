import type { Profile } from "@/models/profile";
import { mealHref, type DayMenu } from "./food";
import { sessionMinutes, type PlannedDay } from "./training";
import { toMinutes } from "./time";
import type { Plan } from "./plan";

export type EventKind = "wake" | "meal" | "train" | "move" | "caffeine" | "dim" | "sleep";

export interface DayEvent {
  id: string;
  kind: EventKind;
  /** Minutes after midnight. May pass 1440 for sleep after midnight. */
  start: number;
  minutes?: number;
  title: string;
  detail: string;
  href?: string;
  /** Can be ticked off. */
  task: boolean;
  proteinG?: number;
  kcal?: number;
}

export interface DayTimes {
  wake: number;
  bed: number;
  lightsDim: number;
  lastCaffeine: number;
  breakfast: number;
  lunch: number;
  snack: number;
  train: number;
  dinner: number;
}

/** Hours before bed for the last coffee or strong tea. */
export const CAFFEINE_HOURS = 9;

/** Bedtime is worked back from waking: planned sleep plus 15 minutes to fall asleep. */
export function dayTimes(profile: Profile, trainingMinutes: number): DayTimes {
  const wake = toMinutes(profile.wake.value);
  const sleepNeed = Math.min(9, Math.max(7, profile.sleepHours.value)) * 60;
  const bed = wake + 1440 - sleepNeed - 15;
  const train = toMinutes(profile.trainAt.value);
  const morningTraining = train < toMinutes("11:00");
  const breakfast = morningTraining ? train + trainingMinutes + 30 : wake + 60;
  const lunch = Math.max(breakfast + 240, toMinutes("13:00"));
  const snack = morningTraining ? toMinutes("17:00") : Math.max(lunch + 180, train - 75);
  // With reflux, dinner starts just over three hours before bed, unless work and travel push it later.
  const gap = profile.reflux.value ? 195 : 105;
  // Coffee and tea cut iron absorption, so the last one is never within an hour of lunch.
  const cutoff = bed - CAFFEINE_HOURS * 60;
  const lastCaffeine = Math.abs(cutoff - lunch) < 60 ? lunch - 60 : cutoff;
  const home = toMinutes(profile.workEnd.value) + profile.commuteMinutes.value + 10;
  const dinner = morningTraining ? Math.max(Math.min(toMinutes("20:00"), bed - gap), home) : Math.min(train + trainingMinutes + 40, bed - 105);
  return {
    wake,
    bed,
    lightsDim: bed - 60,
    lastCaffeine,
    breakfast,
    lunch,
    snack,
    train,
    dinner,
  };
}

export function dayName(day: PlannedDay): string {
  if (day.kind === "strength" && day.session) return day.session.name;
  if (day.kind === "aerobic") return "Brisk walk or easy cycling";
  return "Rest day";
}

export function aerobicSession(plan: Plan): number {
  const days = plan.week.filter((d) => d.kind === "aerobic").length || 1;
  return Math.round(plan.phase.aerobicMinutes / days / 5) * 5;
}

export function buildDay(profile: Profile, plan: Plan, weekday: number): DayEvent[] {
  const day = plan.week[weekday];
  const menu: DayMenu = plan.menu[weekday];
  const minutes = day.session ? sessionMinutes(day.session) : day.kind === "aerobic" ? aerobicSession(plan) : 0;
  const t = dayTimes(profile, minutes || 45);
  const [breakfast, lunch, snack, dinner] = menu.meals;

  const meal = (m: typeof breakfast, start: number): DayEvent => ({
    id: m.slot,
    kind: "meal",
    start,
    title: m.name,
    detail: m.part ? `With ${m.part.label}` : "",
    href: mealHref(m, weekday),
    task: true,
    proteinG: Math.round(m.nutrition.protein),
    kcal: Math.round(m.nutrition.kcal),
  });

  const events: DayEvent[] = [
    {
      id: "wake",
      kind: "wake",
      start: t.wake,
      title: "Get up and go into daylight",
      detail: "Ten minutes outside, or by the brightest window you have.",
      task: true,
    },
    meal(breakfast, t.breakfast),
    meal(lunch, t.lunch),
    {
      id: "caffeine",
      kind: "caffeine",
      start: t.lastCaffeine,
      title: "Last coffee or strong tea",
      detail: "Well before bed, and an hour clear of lunch so it does not block iron.",
      task: false,
    },
    meal(snack, t.snack),
  ];

  if (day.session) {
    events.push({
      id: "train",
      kind: "train",
      start: t.train,
      minutes,
      title: day.session.name,
      detail: `${day.session.focus}. ${day.session.exercises.length} exercises, about ${minutes} minutes.`,
      href: `/training/session/${day.session.id}`,
      task: true,
    });
  } else if (day.kind === "aerobic") {
    events.push({
      id: "train",
      kind: "move",
      start: t.train,
      minutes,
      title: "Brisk walk or easy cycling",
      detail: `${minutes} minutes at a pace where you can talk but not sing.`,
      href: "/training#aerobic",
      task: true,
    });
  } else {
    events.push({
      id: "train",
      kind: "move",
      start: t.train,
      minutes: 20,
      title: "Rest day, with an easy walk",
      detail: "Twenty relaxed minutes. Nothing that needs recovering from.",
      href: "/recovery",
      task: true,
    });
  }

  const lateDinner = profile.reflux.value && t.bed - t.dinner < 195;
  const dinnerEvent = meal(dinner, t.dinner);
  events.push(lateDinner ? { ...dinnerEvent, detail: `${dinnerEvent.detail ? `${dinnerEvent.detail}. ` : ""}Cook it ahead. If nights bring reflux, pack it and eat at work instead.` } : dinnerEvent);
  if (toMinutes(profile.workEnd.value) - toMinutes(profile.workStart.value) >= 360) {
    events.push({ id: "breaks", kind: "move", start: toMinutes(profile.workStart.value) + 60, title: "Stand and walk for two minutes", detail: "Then once an hour while you are at your desk.", task: false });
  }
  if (profile.reflux.value || day.kind === "strength") {
    events.push({
      id: "walk",
      kind: "move",
      start: t.dinner + 40,
      minutes: 20,
      title: "Easy walk after dinner",
      detail: profile.reflux.value ? "Twenty relaxed minutes. Stay upright until bed." : "Twenty relaxed minutes.",
      task: true,
    });
  }

  events.push(
    {
      id: "dim",
      kind: "dim",
      start: t.lightsDim,
      title: "Dim the lights and put the phone away",
      detail: "Lay out tomorrow's clothes and soak tomorrow's pulses.",
      task: true,
    },
    {
      id: "sleep",
      kind: "sleep",
      start: t.bed,
      title: "Lights out",
      detail: `Gives you ${profile.sleepHours.value} hours before you get up.`,
      task: false,
    },
  );

  return events.sort((a, b) => a.start - b.start);
}
