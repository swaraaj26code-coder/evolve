import type { EvidenceLevel } from "./status";

export type Access = "full-text" | "abstract" | "official-page" | "table";

export interface Reference {
  id: string;
  pmid?: string | null;
  doi?: string | null;
  pmc?: string | null;
  url?: string | null;
  authors: string;
  year: number | null;
  title: string;
  journal: string;
  type: string;
  topic: string;
  sample: string;
  population: string;
  exposure: string;
  finding: string;
  limitations: string;
  confidence: "high" | "moderate" | "low" | "very-low";
  applies: string;
  /** How much of the source was read for this project. */
  access: Access;
  funding?: string | null;
}

export interface Claim {
  id: string;
  topic: string;
  claim: string;
  status: EvidenceLevel;
  practice: string;
  counter: string | null;
  relevance: string;
  refs: string[];
}

export interface Interaction {
  id: string;
  foodA: string;
  foodB: string;
  mechanism: string;
  category: string;
  effect: string;
  isReal: string;
  clinicallyMeaningful: string;
  meaningNote: string;
  quantityTiming: string;
  adverse: string | null;
  relevance: string;
  recommendation: string;
  evidence: EvidenceLevel;
  humanData: boolean;
  refs: string[];
}

export interface Processing { method: string; foods: string; whatChanges: string; humanEvidence: string | null; labEvidence: string | null; howTo: string; safety: string | null; refs: string[] }
export interface DigestionStage { stage: string; where: string; typicalTime: string; whatHappens: string; absorbedHere: string; practicalNote: string; refs: string[] }
export interface Allowance { nutrient: string; key: string; unit: string; kind: string; men: Limits; women: Limits; note: string | null; source: string | null; sourceUrl: string | null }
export interface Limits { ear: number | null; rda: number | null; tul: number | null }
export interface BloodTest { test: string; justifiedWhen: string; notNeededWhen: string; whatItCannotTell: string; refs: string[] }
export interface SeekCare { sign: string; action: string; why: string }
export interface Supplement {
  id: string; name: string; group: string; category: "A" | "B" | "C" | "D"; categoryReason: string; whatItDoes: string; mechanism: string; humanEvidence: string;
  outcomes: Record<string, string>; dietFit: string; dose: string; risks: string; interactions: string; monitoring: string; whenStopped: string; necessity: string; foodFirst: string; refs: string[];
}
export interface Avoid { name: string; reason: string; refs: string[] }
export interface QualityCheck { check: string; how: string; why: string; refs: string[] }
export interface RecoveryPractice { id: string; practice: string; howMuch: string; why: string; evidence: string; refs: string[] }
