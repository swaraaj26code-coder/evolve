import { Bone, Matrix4, Quaternion, Skeleton, Vector3 } from "three";
import rig from "@/data/rig.json";

export type Side = "L" | "R";
export const SIDES: Side[] = ["L", "R"];
export const RIG_SCALE = rig.scale;

type JointName = keyof typeof rig.joints;
const PARENT: Record<string, string> = {
  lumbar: "pelvis", thorax: "lumbar", neck: "thorax", head: "neck",
  scapula: "thorax", shoulderMid: "scapula", upperarm: "scapula", elbowMid: "upperarm", forearm: "upperarm",
  twist: "forearm", hand: "forearm", fingers: "hand", tips: "fingers", thumb: "hand",
  hipMid: "pelvis", thigh: "pelvis", kneeMid: "thigh", shin: "thigh", foot: "shin", toes: "foot",
};
/** Helper bones sit on the joint they soften. */
const AT: Record<string, JointName> = { shoulderMid: "upperarm", elbowMid: "forearm", twist: "forearm", hipMid: "thigh", kneeMid: "shin" };

const split = (name: string): [string, Side | null] => (/[LR]$/.test(name) ? [name.slice(0, -1), name.slice(-1) as Side] : [name, null]);

/** Rest position of a joint in metres. The dataset is symmetrical, so the right side mirrors the left. */
export function restJoint(name: string): Vector3 {
  const [base, side] = split(name);
  const [x, y, z] = rig.joints[(AT[base] ?? base) as JointName];
  return new Vector3(side === "R" ? -x : x, y, z);
}

export interface Rig {
  root: Bone;
  bones: Record<string, Bone>;
  skeleton: Skeleton;
}

/** In the rest pose every bone is aligned with the world, so a segment's world rotation is its whole pose. */
export function createRig(): Rig {
  const bones: Record<string, Bone> = {};
  for (const name of rig.bones) {
    const bone = new Bone();
    bone.name = name;
    bones[name] = bone;
  }
  for (const name of rig.bones) {
    const [base, side] = split(name);
    const parent = PARENT[base];
    const at = restJoint(name);
    if (!parent) {
      bones[name].position.copy(at);
      continue;
    }
    const parentName = bones[parent] ? parent : `${parent}${side}`;
    bones[name].position.copy(at).sub(restJoint(parentName));
    bones[parentName].add(bones[name]);
  }
  const list = rig.bones.map((n) => bones[n]);
  const inverses = rig.bones.map((n) => new Matrix4().makeTranslation(restJoint(n).negate()));
  return { root: bones.pelvis, bones, skeleton: new Skeleton(list, inverses) };
}

export interface SolvedPose {
  /** World position of the pelvis joint. */
  root: Vector3;
  /** World rotation of each driven segment. */
  world: Record<string, Quaternion>;
}

const HALF = new Quaternion(), inv = new Quaternion();

/** Writes a solved pose into the bones and turns each helper half as far as its joint. */
export function applyPose({ bones }: Rig, pose: SolvedPose) {
  bones.pelvis.position.copy(pose.root);
  const local = (name: string, parent: string) => bones[name].quaternion.copy(inv.copy(pose.world[parent]).invert().multiply(pose.world[name]));
  bones.pelvis.quaternion.copy(pose.world.pelvis);
  local("lumbar", "pelvis"); local("thorax", "lumbar"); local("neck", "thorax"); local("head", "neck");
  for (const s of SIDES) {
    local(`scapula${s}`, "thorax"); local(`upperarm${s}`, `scapula${s}`); local(`forearm${s}`, `upperarm${s}`);
    local(`twist${s}`, `forearm${s}`); local(`hand${s}`, `forearm${s}`); local(`fingers${s}`, `hand${s}`); local(`tips${s}`, `fingers${s}`); local(`thumb${s}`, `hand${s}`);
    local(`thigh${s}`, "pelvis"); local(`shin${s}`, `thigh${s}`); local(`foot${s}`, `shin${s}`); local(`toes${s}`, `foot${s}`);
    for (const [helper, joint] of [["shoulderMid", "upperarm"], ["elbowMid", "forearm"], ["hipMid", "thigh"], ["kneeMid", "shin"]])
      bones[`${helper}${s}`].quaternion.slerpQuaternions(HALF.identity(), bones[`${joint}${s}`].quaternion, 0.5);
  }
  bones.pelvis.updateMatrixWorld(true);
}
