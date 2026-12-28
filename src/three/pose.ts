import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";
import { restJoint, SIDES, type Side, type SolvedPose } from "./rig";

/**
 * A pose in terms a coach would use. Metres and degrees; the figure faces +z, its left is +x.
 * Limb vectors are written for the left side and mirrored for the right.
 */
export type V3 = readonly [number, number, number];

export interface ArmPose {
  /** Wrist target. Leave out to drive the arm by `dir` and `elbow` instead. */
  wrist?: V3;
  /** What the wrist target is measured from. */
  from?: "world" | "shoulder" | "thorax";
  /** Direction of the upper arm, when there is no wrist target. */
  dir?: V3;
  /** Elbow bend in degrees, with `dir`. */
  elbow?: number;
  /** Where the point of the elbow faces. */
  pole: V3;
  /** Where the palm faces. The forearm turns to match, within its range. */
  palm?: V3;
  /** Turns the forearm by this many degrees from palm-up instead of aiming the palm. 90 is a neutral grip. */
  turn?: number;
  /** Wrist extension (back of the hand toward the forearm), degrees. */
  bend?: number;
  /** 0 is an open hand, 1 a closed grip. */
  grip?: number;
}

export interface LegPose {
  /** Ankle target in world space. Leave out to drive the leg by `dir` and `knee`. */
  ankle?: V3;
  dir?: V3;
  knee?: number;
  /** Where the kneecap faces. */
  pole: V3;
  /** Foot pitch against the floor: positive lifts the heel. */
  pitch?: number;
  /** Toe-out in degrees. By default the foot follows the kneecap. */
  yaw?: number;
  /** Turns the foot with the shin instead of the floor (sitting, lying). Value is plantar flexion in degrees. */
  point?: number;
  /** Toes stay flat while the heel lifts. */
  toes?: number;
}

export interface Pose {
  pelvis: V3;
  /** Forward lean of the pelvis. 90 is face down, −90 is on the back. */
  lean: number;
  /** Turn and side bend of the pelvis. */
  turn?: number;
  side?: number;
  /** Forward bend added at the lower back and at the upper back. */
  lumbar?: number;
  thorax?: number;
  neck?: number;
  head?: number;
  /** Shoulder blades: positive slides them forward, negative draws them together. */
  reach?: number;
  shrug?: number;
  arm: ArmPose;
  armR?: Partial<ArmPose>;
  leg: LegPose;
  legR?: Partial<LegPose>;
}

export interface JointAngles {
  hip: number;
  hipExtension: number;
  knee: number;
  ankle: number;
  shoulder: number;
  elbow: number;
  forearm: number;
  lumbar: number;
}

export interface Solved extends SolvedPose {
  joints: Record<string, Vector3>;
  angles: Record<Side, JointAngles>;
  /** How far any target lies beyond reach, in metres. Zero for a sound pose. */
  miss: number;
}

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const rad = MathUtils.degToRad, deg = MathUtils.radToDeg;
const about = (axis: Vector3, degrees: number) => new Quaternion().setFromAxisAngle(axis, rad(degrees));
const vec = (v: V3, side: Side) => new Vector3(side === "R" ? -v[0] : v[0], v[1], v[2]);
const across = (v: Vector3, axis: Vector3) => v.clone().addScaledVector(axis, -v.dot(axis));

/** Rotation that carries the rest frame (along, bend) onto a new one. */
function carry(along: Vector3, bend: Vector3, toAlong: Vector3, toBend: Vector3): Quaternion {
  const basis = (a: Vector3, b: Vector3) => {
    const u = a.clone().normalize(), v = across(b, u).normalize();
    return new Matrix4().makeBasis(u, v, u.clone().cross(v));
  };
  return new Quaternion().setFromRotationMatrix(basis(toAlong, toBend).multiply(basis(along, bend).transpose()));
}

/** Middle joint of a two-part limb. */
function middle(start: Vector3, end: Vector3, a: number, b: number, pole: Vector3): { joint: Vector3; miss: number } {
  const line = end.clone().sub(start), full = line.length(), reach = a + b - 0.0015;
  const d = Math.min(Math.max(full, Math.abs(a - b) + 0.02), reach);
  const u = line.normalize(), p = across(pole, u).normalize();
  const cos = (a * a + d * d - b * b) / (2 * a * d);
  return { joint: start.clone().addScaledVector(u, a * cos).addScaledVector(p, a * Math.sqrt(Math.max(0, 1 - cos * cos))), miss: Math.max(0, full - reach) };
}

const REST = Object.fromEntries(
  ["pelvis", "lumbar", "thorax", "neck", "head"].map((n) => [n, restJoint(n)]).concat(
    SIDES.flatMap((s) => ["scapula", "upperarm", "forearm", "hand", "fingers", "thigh", "shin", "foot"].map((n) => [`${n}${s}`, restJoint(`${n}${s}`)])),
  ),
) as Record<string, Vector3>;

export function solve(pose: Pose): Solved {
  const world: Record<string, Quaternion> = {}, joints: Record<string, Vector3> = {};
  const angles = {} as Record<Side, JointAngles>;
  let miss = 0;
  const place = (child: string, parent: string) => joints[parent].clone().add(REST[child].clone().sub(REST[parent]).applyQuaternion(world[parent]));

  joints.pelvis = new Vector3(...pose.pelvis);
  world.pelvis = about(Y, pose.turn ?? 0).multiply(about(X, pose.lean)).multiply(about(Z, pose.side ?? 0));
  const chain = (name: string, parent: string, bend: number) => {
    joints[name] = place(name, parent);
    world[name] = world[parent].clone().multiply(about(X, bend));
  };
  chain("lumbar", "pelvis", pose.lumbar ?? 0);
  chain("thorax", "lumbar", pose.thorax ?? 0);
  chain("neck", "thorax", pose.neck ?? 0);
  chain("head", "neck", pose.head ?? 0);

  for (const s of SIDES) {
    const sign = s === "L" ? 1 : -1;
    const arm: ArmPose = { ...pose.arm, ...(s === "R" ? pose.armR : null) }, leg: LegPose = { ...pose.leg, ...(s === "R" ? pose.legR : null) };
    const [scap, upper, fore, hand] = [`scapula${s}`, `upperarm${s}`, `forearm${s}`, `hand${s}`];

    /* Arm */
    joints[scap] = place(scap, "thorax");
    const a1 = REST[fore].distanceTo(REST[upper]), a2 = REST[hand].distanceTo(REST[fore]);
    const restUpper = REST[fore].clone().sub(REST[upper]).normalize(), restFore = REST[hand].clone().sub(REST[fore]).normalize();
    const pole = vec(arm.pole, s);
    let lift = 0, elbow = new Vector3(), wrist = new Vector3();
    // The blade follows the arm, and moving it moves the shoulder, so settle in three passes.
    for (let pass = 0; pass < 3; pass++) {
      world[scap] = world.thorax.clone().multiply(about(Y, -sign * (pose.reach ?? 0))).multiply(about(Z, sign * (lift + (pose.shrug ?? 0))));
      joints[upper] = place(upper, scap);
      if (arm.wrist) {
        const t = vec(arm.wrist, s);
        wrist = arm.from === "shoulder" ? t.add(joints[upper]) : arm.from === "thorax" ? t.applyQuaternion(world.thorax).add(joints.thorax) : t;
        const m = middle(joints[upper], wrist, a1, a2, pole);
        elbow = m.joint;
        if (pass === 2) miss = Math.max(miss, m.miss);
      } else {
        const d = vec(arm.dir ?? [0.15, -1, 0], s).normalize();
        elbow = joints[upper].clone().addScaledVector(d, a1);
        const b = across(pole, d).normalize().negate(), e = rad(arm.elbow ?? 0);
        wrist = elbow.clone().addScaledVector(d, Math.cos(e) * a2).addScaledVector(b, Math.sin(e) * a2);
      }
      const down = new Vector3(0, -1, 0).applyQuaternion(world.thorax), raised = deg(elbow.clone().sub(joints[upper]).angleTo(down));
      lift = MathUtils.clamp((raised - 35) * 0.2, 0, 27);
    }
    joints[fore] = elbow;
    const along = elbow.clone().sub(joints[upper]).normalize();
    const forward = wrist.clone().sub(elbow).normalize();
    joints[hand] = elbow.clone().addScaledVector(forward, a2);
    const bendTo = across(pole, along).normalize().negate();
    world[upper] = carry(restUpper, Z, along, bendTo);
    // The forearm shares the hinge of the elbow.
    const hinge = along.clone().cross(bendTo), restHinge = restUpper.clone().cross(across(Z, restUpper).normalize());
    world[fore] = carry(restFore, restHinge, forward, hinge);

    // Palm: forward in the rest pose. Turning it inward and back is pronation.
    const natural = across(Z.clone().applyQuaternion(world[fore]), forward).normalize(), wanted = across(vec(arm.palm ?? [0, 0, 1], s), forward).normalize();
    let turn = deg(natural.angleTo(wanted)) * Math.sign(natural.clone().cross(wanted).dot(forward) || 1) * sign;
    if (turn < -40) turn += 360;
    const pronation = arm.turn ?? MathUtils.clamp(turn, -5, 172);
    world[`twist${s}`] = world[fore].clone().multiply(new Quaternion().setFromAxisAngle(restFore, rad((sign * pronation) / 2)));
    const turned = world[fore].clone().multiply(new Quaternion().setFromAxisAngle(restFore, rad(sign * pronation)));
    const wristAxis = restFore.clone().cross(Z).normalize();
    world[hand] = turned.multiply(new Quaternion().setFromAxisAngle(wristAxis, rad(-(arm.bend ?? 0))));
    const curl = arm.grip ?? 0;
    world[`fingers${s}`] = world[hand].clone().multiply(new Quaternion().setFromAxisAngle(wristAxis, rad(8 + curl * 62)));
    world[`tips${s}`] = world[`fingers${s}`].clone().multiply(new Quaternion().setFromAxisAngle(wristAxis, rad(10 + curl * 88)));
    world[`thumb${s}`] = world[hand].clone().multiply(new Quaternion().setFromAxisAngle(restFore, rad(-sign * curl * 38))).multiply(new Quaternion().setFromAxisAngle(wristAxis, rad(curl * 22)));

    /* Leg */
    const [thigh, shin, foot] = [`thigh${s}`, `shin${s}`, `foot${s}`];
    joints[thigh] = place(thigh, "pelvis");
    const l1 = REST[shin].distanceTo(REST[thigh]), l2 = REST[foot].distanceTo(REST[shin]);
    const restThigh = REST[shin].clone().sub(REST[thigh]).normalize(), restShin = REST[foot].clone().sub(REST[shin]).normalize();
    const kneePole = vec(leg.pole, s);
    let ankle: Vector3;
    if (leg.ankle) {
      ankle = vec(leg.ankle, s);
      const m = middle(joints[thigh], ankle, l1, l2, kneePole);
      joints[shin] = m.joint;
      miss = Math.max(miss, m.miss);
    } else {
      const d = vec(leg.dir ?? [0, -1, 0], s).normalize(), b = across(kneePole, d).normalize().negate(), k = rad(leg.knee ?? 0);
      joints[shin] = joints[thigh].clone().addScaledVector(d, l1);
      ankle = joints[shin].clone().addScaledVector(d, Math.cos(k) * l2).addScaledVector(b, Math.sin(k) * l2);
    }
    const thighDir = joints[shin].clone().sub(joints[thigh]).normalize(), shinDir = ankle.clone().sub(joints[shin]).normalize();
    joints[foot] = joints[shin].clone().addScaledVector(shinDir, l2);
    const back = across(kneePole, thighDir).normalize().negate(), behind = Z.clone().negate();
    world[thigh] = carry(restThigh, behind, thighDir, back);
    const kneeHinge = thighDir.clone().cross(back), restKnee = restThigh.clone().cross(across(behind, restThigh).normalize());
    world[shin] = carry(restShin, restKnee, shinDir, kneeHinge);
    if (leg.point !== undefined) world[foot] = world[shin].clone().multiply(about(X, leg.point));
    else {
      const yaw = leg.yaw !== undefined ? sign * rad(leg.yaw) : kneePole.z > 0.2 ? Math.atan2(kneePole.x, kneePole.z) : 0;
      world[foot] = new Quaternion().setFromAxisAngle(Y, MathUtils.clamp(yaw, -0.6, 0.6)).multiply(about(X, leg.pitch ?? 0));
    }
    world[`toes${s}`] = world[foot].clone().multiply(about(X, -(leg.toes ?? 0)));

    /* Angles, for the range check and the read-out */
    const local = thighDir.clone().applyQuaternion(world.pelvis.clone().invert());
    const hip = deg(Math.atan2(local.z, -local.y)), upArm = deg(along.angleTo(new Vector3(0, -1, 0).applyQuaternion(world.thorax)));
    const sole = Z.clone().applyQuaternion(world[foot]), leg90 = deg(sole.angleTo(shinDir));
    const restSole = deg(Z.angleTo(restShin));
    angles[s] = {
      hip: Math.max(0, hip), hipExtension: Math.max(0, -hip), knee: deg(thighDir.angleTo(shinDir)), ankle: leg90 - restSole,
      shoulder: upArm, elbow: deg(along.angleTo(forward)), forearm: pronation, lumbar: Math.abs(pose.lumbar ?? 0) + Math.abs(pose.thorax ?? 0),
    };
  }
  return { root: joints.pelvis, world, joints, angles, miss };
}

/** Blends two poses. Directions are blended and renormalised by the solver, so hinge joints swing in arcs. */
export function blend(a: Pose, b: Pose, t: number): Pose {
  const n = (x: number | undefined, y: number | undefined) => (x === undefined && y === undefined ? undefined : MathUtils.lerp(x ?? 0, y ?? 0, t));
  const v = (x: V3 | undefined, y: V3 | undefined): V3 | undefined => (x && y ? [MathUtils.lerp(x[0], y[0], t), MathUtils.lerp(x[1], y[1], t), MathUtils.lerp(x[2], y[2], t)] : (x ?? y));
  const swing = (x: V3 | undefined, y: V3 | undefined): V3 | undefined => {
    if (!x || !y) return x ?? y;
    const p = new Vector3(...x).normalize(), q = new Vector3(...y).normalize(), turn = new Quaternion().setFromUnitVectors(p, q);
    return p.applyQuaternion(new Quaternion().slerp(turn, t)).toArray() as unknown as V3;
  };
  const arm = <T extends Partial<ArmPose>>(x: T, y: T): T => ({ ...x, wrist: v(x.wrist, y.wrist), dir: swing(x.dir, y.dir), elbow: n(x.elbow, y.elbow), pole: v(x.pole, y.pole), palm: v(x.palm, y.palm), turn: n(x.turn, y.turn), bend: n(x.bend, y.bend), grip: n(x.grip, y.grip) });
  const leg = <T extends Partial<LegPose>>(x: T, y: T): T => ({ ...x, ankle: v(x.ankle, y.ankle), dir: swing(x.dir, y.dir), knee: n(x.knee, y.knee), pole: v(x.pole, y.pole), pitch: n(x.pitch, y.pitch), yaw: n(x.yaw, y.yaw), point: n(x.point, y.point), toes: n(x.toes, y.toes) });
  const drop = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, val]) => val !== undefined)) as T;
  return {
    pelvis: v(a.pelvis, b.pelvis)!, lean: n(a.lean, b.lean)!, turn: n(a.turn, b.turn), side: n(a.side, b.side), lumbar: n(a.lumbar, b.lumbar), thorax: n(a.thorax, b.thorax), neck: n(a.neck, b.neck), head: n(a.head, b.head),
    reach: n(a.reach, b.reach), shrug: n(a.shrug, b.shrug),
    arm: drop(arm(a.arm, b.arm)), leg: drop(leg(a.leg, b.leg)),
    armR: a.armR || b.armR ? drop(arm({ ...a.arm, ...a.armR }, { ...b.arm, ...b.armR })) : undefined,
    legR: a.legR || b.legR ? drop(leg({ ...a.leg, ...a.legR }, { ...b.leg, ...b.legR })) : undefined,
  };
}
