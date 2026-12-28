import { MOTIONS } from "@/three/motions";
import { at, duration, starts } from "@/three/playback";
import { solve, type JointAngles } from "@/three/pose";

export type JointKey = "hip" | "knee" | "ankle" | "shoulder" | "elbow";
export const JOINT_LABEL: Record<JointKey, string> = { hip: "Hip bend", knee: "Knee bend", ankle: "Ankle bend", shoulder: "Shoulder lift", elbow: "Elbow bend" };
const KEYS = Object.keys(JOINT_LABEL) as JointKey[];

export interface JointRange { key: JointKey; from: number; to: number }

/** Hip bend, minus any extension behind the body. */
export const angleOf = (a: JointAngles, key: JointKey) => (key === "hip" && a.hipExtension > 0 ? -a.hipExtension : a[key]);

/** Joints that travel at least 12 degrees in this exercise, with their smallest and largest angle. */
export function jointRanges(slug: string): JointRange[] {
  const motion = MOTIONS[slug], total = duration(motion);
  const frames = Array.from({ length: 25 }, (_, i) => solve(at(motion, (i / 24) * total * 0.9999).pose).angles.L);
  return KEYS.map((key) => { const v = frames.map((f) => angleOf(f, key)); return { key, from: Math.round(Math.min(...v)), to: Math.round(Math.max(...v)) }; }).filter((r) => r.to - r.from >= 12);
}

export interface PhaseInfo { name: string; start: number; seconds: number }
export function phasesOf(slug: string): PhaseInfo[] {
  const motion = MOTIONS[slug], begin = starts(motion);
  return motion.phases.map((p, i) => ({ name: p.name, start: begin[i], seconds: p.seconds }));
}
export const lengthOf = (slug: string) => duration(MOTIONS[slug]);
