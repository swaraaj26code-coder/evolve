import { blend, solve, type Pose, type Solved } from "./pose";
import { Vector3 } from "three";
import type { View } from "./stage";
import type { Motion } from "./motions";

const ease = (t: number) => t * t * (3 - 2 * t);
export const duration = (m: Motion) => m.phases.reduce((s, p) => s + p.seconds, 0);

/** The pose at a time in seconds, looping. */
export function at(motion: Motion, seconds: number): { pose: Pose; phase: number } {
  const total = duration(motion);
  let t = ((seconds % total) + total) % total, from = 0;
  for (let i = 0; i < motion.phases.length; i++) {
    const { to, seconds: length } = motion.phases[i];
    if (t <= length || i === motion.phases.length - 1) {
      return { pose: from === to ? motion.poses[to] : blend(motion.poses[from], motion.poses[to], ease(Math.min(1, t / length))), phase: i };
    }
    t -= length;
    from = to;
  }
  return { pose: motion.poses[0], phase: 0 };
}

/** Second at which each phase begins. */
export function starts(motion: Motion): number[] {
  return motion.phases.map((_, i) => motion.phases.slice(0, i).reduce((s, p) => s + p.seconds, 0));
}

const JOINT = { handL: "handL", handR: "handR", pelvis: "pelvis", ankleL: "footL" } as const;

export function tracked({ joints: j }: Solved, track: Motion["track"]): [number, number, number] {
  return track === "hands" ? j.handL.clone().add(j.handR).multiplyScalar(0.5).toArray() : j[JOINT[track]].toArray();
}

/** The line a joint draws through one repetition. */
export function trajectory(motion: Motion, samples = 40): [number, number, number][] {
  const total = duration(motion);
  return Array.from({ length: samples }, (_, i) => tracked(solve(at(motion, (i / (samples - 1)) * total * 0.9999).pose), motion.track));
}

/** A camera that holds the whole repetition: every joint in every frame, plus room for flesh and equipment. */
export function frame(motion: Motion): View & { width: number } {
  const [turn, tilt] = motion.view, a = (turn * Math.PI) / 180, t = (tilt * Math.PI) / 180, total = duration(motion);
  const back = new Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)), right = new Vector3(Math.cos(a), 0, -Math.sin(a)), up = back.clone().cross(right);
  const points = Array.from({ length: 13 }, (_, i) => Object.values(solve(at(motion, (i / 12) * total * 0.9999).pose).joints)).flat();
  for (const p of motion.props) {
    if (p.kind === "bench" || p.kind === "box") points.push(new Vector3(...p.at));
    if (p.kind === "bar") points.push(new Vector3(p.width / 2, p.y, p.z), new Vector3(-p.width / 2, p.y, p.z));
    if (p.kind === "cable") points.push(new Vector3(...p.from).multiplyScalar(0.9));
  }
  const span = (axis: Vector3) => { const v = points.map((p) => p.dot(axis)); return [Math.min(...v), Math.max(...v)]; };
  const [x0, x1] = span(right), [y0, y1] = span(up), [, z1] = span(back), load = motion.props.some((p) => p.kind === "barbell" || p.kind === "plate") ? 0.62 : 0.46;
  const aim = right.clone().multiplyScalar((x0 + x1) / 2).addScaledVector(up, (y0 + y1) / 2 + 0.03);
  const height = y1 - y0 + 0.36;
  return { turn, tilt, distance: height / 0.573 + z1 * 0.7, aim: aim.toArray(), width: x1 - x0 + load };
}
