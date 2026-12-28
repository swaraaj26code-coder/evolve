export type Sex = "male" | "female";
export type Goal = "balanced" | "gain" | "lose";
export type Experience = "none" | "some" | "regular";
export type Equipment = "gym" | "dumbbells" | "bodyweight";
export type Allergen = "egg" | "dairy" | "soy" | "gluten" | "peanut" | "treenut" | "sesame";
export type CityId =
  | "thane"
  | "mumbai"
  | "pune"
  | "delhi"
  | "bengaluru"
  | "hyderabad"
  | "chennai"
  | "kolkata"
  | "ahmedabad";

/** Answers a person has given. A field that is absent has not been answered. */
export interface Answers {
  age?: number;
  sex?: Sex;
  heightCm?: number;
  weightKg?: number;
  waistCm?: number;
  goal?: Goal;

  eggs?: boolean;
  dairy?: boolean;
  soy?: boolean;
  whey?: boolean;
  allergies?: Allergen[];
  gutSymptoms?: boolean;
  reflux?: boolean;
  teaWithMeals?: boolean;
  budgetPerDay?: number;
  cookMinutes?: number;

  city?: CityId;
  wake?: string;
  workStart?: string;
  workEnd?: string;
  /** One way, in minutes. */
  commuteMinutes?: number;
  trainAt?: string;
  sleepHours?: number;
  steps?: number;

  experience?: Experience;
  daysPerWeek?: 2 | 3 | 4;
  equipment?: Equipment;

  bloodPressureKnown?: boolean;
  reportsSeen?: boolean;
  /** Ids of screening questions answered "yes". An empty list means all were answered "no". */
  screening?: string[];
  pregnant?: boolean;
}

export type AnswerKey = keyof Answers;

/** Where the value used by the plan came from. */
export type Origin = "given" | "assumed" | "missing";

export interface Resolved<T> {
  value: T;
  origin: Origin;
}

/** The profile the engine works with: every field has a value and says where it came from. */
export interface Profile {
  age: Resolved<number>;
  sex: Resolved<Sex | null>;
  heightCm: Resolved<number>;
  weightKg: Resolved<number>;
  waistCm: Resolved<number | null>;
  goal: Resolved<Goal>;

  eggs: Resolved<boolean>;
  dairy: Resolved<boolean>;
  soy: Resolved<boolean>;
  whey: Resolved<boolean>;
  allergies: Resolved<Allergen[]>;
  gutSymptoms: Resolved<boolean>;
  reflux: Resolved<boolean>;
  teaWithMeals: Resolved<boolean>;
  budgetPerDay: Resolved<number | null>;
  cookMinutes: Resolved<number>;

  city: Resolved<CityId>;
  wake: Resolved<string>;
  workStart: Resolved<string>;
  workEnd: Resolved<string>;
  commuteMinutes: Resolved<number>;
  trainAt: Resolved<string>;
  sleepHours: Resolved<number>;
  steps: Resolved<number>;

  experience: Resolved<Experience>;
  daysPerWeek: Resolved<2 | 3 | 4>;
  equipment: Resolved<Equipment>;

  screening: Resolved<string[] | null>;
  pregnant: Resolved<boolean>;
}
