/**
 * How sure we are about a piece of information.
 * Every number and claim in the app carries one of these four.
 */
export type Status = "verified" | "estimated" | "uncertain" | "missing";

export const STATUS_LABEL: Record<Status, string> = {
  verified: "Verified",
  estimated: "Estimated",
  uncertain: "Uncertain",
  missing: "Missing",
};

export const STATUS_MEANING: Record<Status, string> = {
  verified: "You entered it, or it was checked against its original source.",
  estimated: "Worked out from your answers with an equation or a food table.",
  uncertain: "Studies disagree, or the estimate rests on an assumption.",
  missing: "Not known yet. We say what it would change.",
};

/** Strength of a scientific claim, in the five levels the research brief asked for. */
export type EvidenceLevel =
  | "established"
  | "context-dependent"
  | "preliminary"
  | "theoretical"
  | "unsupported";

export const EVIDENCE_LABEL: Record<EvidenceLevel, string> = {
  established: "Strong",
  "context-dependent": "Moderate, depends on context",
  preliminary: "Limited",
  theoretical: "Emerging, mechanism only",
  unsupported: "Insufficient",
};

export const EVIDENCE_STATUS: Record<EvidenceLevel, Status> = {
  established: "verified",
  "context-dependent": "verified",
  preliminary: "uncertain",
  theoretical: "uncertain",
  unsupported: "uncertain",
};
