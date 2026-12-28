export interface ScreeningQuestion {
  id: string;
  label: string;
  /** Shown when the answer is yes. */
  advice: string;
  /** Whether strength and hard aerobic work should wait for a doctor's yes. */
  waitForDoctor: boolean;
}

/** General pre-exercise screening topics, in our own words. Not a diagnosis. */
export const SCREENING: ScreeningQuestion[] = [
  {
    id: "heart",
    label: "A doctor has told me I have a heart condition or high blood pressure",
    advice: "See your doctor before you start strength or hard aerobic training, and take this plan with you.",
    waitForDoctor: true,
  },
  {
    id: "chest-pain",
    label: "I get chest pain, at rest or when I am active",
    advice: "Have this checked before any training. Chest pain that is new, severe or lasts more than a few minutes needs emergency care now.",
    waitForDoctor: true,
  },
  {
    id: "fainting",
    label: "I have fainted, or lost my balance from dizziness, in the last year",
    advice: "Find out why before you train alone or lift anything heavy.",
    waitForDoctor: true,
  },
  {
    id: "condition",
    label: "I have another long-term condition, such as diabetes, kidney, liver or thyroid disease",
    advice: "Food, supplement and exercise advice changes with these. Ask your doctor to look over the plan.",
    waitForDoctor: true,
  },
  {
    id: "medicine",
    label: "I take prescribed medicine regularly",
    advice: "Ask your doctor or pharmacist before adding any supplement. Several interact with common medicines.",
    waitForDoctor: false,
  },
  {
    id: "joint",
    label: "I have a bone, joint or muscle problem that movement can make worse",
    advice: "Leave out the hops, use the easier version of each exercise, and see a physiotherapist if pain lasts.",
    waitForDoctor: false,
  },
  {
    id: "supervised",
    label: "A doctor has told me to exercise only under supervision",
    advice: "Follow that advice. Use this plan only with the person supervising you.",
    waitForDoctor: true,
  },
  {
    id: "eating",
    label: "I have, or have had, an eating disorder",
    advice: "Evolve has switched off calorie, weight and waist numbers. Please use any food plan together with your doctor or dietitian.",
    waitForDoctor: false,
  },
];
