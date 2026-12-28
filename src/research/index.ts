import type { Allowance, BloodTest, Claim, DigestionStage, Interaction, Processing, QualityCheck, RecoveryPractice, Reference, SeekCare, Supplement, Avoid } from "@/models/research";
import claims from "./claims.json";
import references from "./references.json";
import tables from "./tables.json";

export const REFERENCES = references as Reference[];
export const REFERENCE_BY_ID: Record<string, Reference> = Object.fromEntries(REFERENCES.map((r) => [r.id, r]));
export const CLAIMS = claims as Claim[];
export const CLAIM_BY_ID: Record<string, Claim> = Object.fromEntries(CLAIMS.map((c) => [c.id, c]));

export function linkFor(r: Reference): string | null {
  if (r.doi) return `https://doi.org/${r.doi}`;
  if (r.url) return r.url;
  return r.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/` : null;
}

const T = tables as unknown as {
  interactions: Interaction[]; processing: Processing[]; digestion: DigestionStage[]; rda: Allowance[]; tests: BloodTest[]; seekCare: SeekCare[]; openQuestions: string[]; supplements: Supplement[]; neverRecommend: Avoid[]; qualityChecks: QualityCheck[]; recoverySystem: RecoveryPractice[];
};
export const INTERACTIONS = T.interactions;
export const PROCESSING = T.processing;
export const DIGESTION = T.digestion;
export const ALLOWANCES = T.rda;
export const BLOOD_TESTS = T.tests;
export const SEEK_CARE = T.seekCare;
export const OPEN_QUESTIONS = T.openQuestions;

export const ACCESS_LABEL: Record<string, string> = { "full-text": "Read in full", abstract: "Summary only", "official-page": "Official page" };
export const SUPPLEMENTS = T.supplements;
export const NEVER = T.neverRecommend;
export const QUALITY_CHECKS = T.qualityChecks;
export const RECOVERY_PRACTICES = T.recoverySystem;
