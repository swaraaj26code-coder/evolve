import type { Answers } from "@/models/profile";

/** An invented adult for the calculations. Not anyone's data. */
export const SAMPLE_ADULT: Answers = {
  age: 30, sex: "male", weightKg: 70, heightCm: 175, goal: "balanced", city: "mumbai",
  eggs: true, dairy: true, soy: true, whey: true, allergies: [], reflux: true,
  workStart: "09:30", workEnd: "19:00", experience: "regular", equipment: "gym", daysPerWeek: 4,
};
