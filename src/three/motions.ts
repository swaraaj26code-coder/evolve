import type { Pose, V3 } from "./pose";

/**
 * Movement for each exercise, written from the technique notes in src/data/exercise-details.ts.
 * Feet, hands and backs are pinned to the floor, bench or bar and the joints are solved from there,
 * so contact points cannot slide. tests/motion.test.ts holds every frame to normal joint ranges.
 */
export interface Phase {
  name: string;
  /** Index in `poses` this phase ends on. It starts where the last one ended; the first starts at 0. */
  to: number;
  seconds: number;
}

export type Attach = "hands" | "handL" | "handR" | "between";

export type Prop =
  | { kind: "dumbbell"; at: Attach }
  | { kind: "barbell"; at: "hands" | "back" | "hips" }
  | { kind: "backpack" }
  | { kind: "bench"; at: V3; tilt?: number; length?: number; width?: number }
  | { kind: "box"; at: V3; size: V3 }
  | { kind: "mat"; at?: V3; length?: number }
  | { kind: "bar"; y: number; z: number; width: number; posts?: boolean }
  | { kind: "cable"; from: V3; handle: "bar" | "row" | "rope" }
  | { kind: "band"; from: V3 }
  | { kind: "plate" }
  | { kind: "roller" }
  | { kind: "sliders" };

export interface Motion {
  poses: Pose[];
  phases: Phase[];
  props: Prop[];
  /** What the drawn path follows. */
  track: "hands" | "handL" | "handR" | "pelvis" | "ankleL";
  /** Camera: angle round the figure (0 front, 90 its left) and height angle. Distance is worked out from the movement. */
  view: [turn: number, tilt: number];
}

const FLOOR = 0.069;
const lower = (to: number, seconds = 2): Phase => ({ name: "Lower", to, seconds });
const lift = (to: number, seconds = 1.2): Phase => ({ name: "Lift", to, seconds });
const hold = (to: number, seconds = 0.5, name = "Pause"): Phase => ({ name, to, seconds });

/** Ankle position when the ball of the foot stays on one spot and the heel lifts by `pitch`. */
function onToes(x: number, floor: number, z: number, pitch: number): V3 {
  const a = (pitch * Math.PI) / 180;
  return [x, floor + 0.052 * Math.cos(a) + 0.107 * Math.sin(a) + 0.017, z + 0.052 * Math.sin(a) - 0.107 * Math.cos(a)];
}

const stand: Pose = {
  pelvis: [0, 0.884, 0], lean: 0,
  arm: { dir: [0.14, -1, 0.02], elbow: 8, pole: [0.2, 0, -1], turn: 90, grip: 0.4 },
  leg: { ankle: [0.1, FLOOR, 0], pole: [0.18, 0, 1] },
};
const HANG = { from: "shoulder", grip: 1 } as const;

/* Squat */
const barArms: Pose["arm"] = { wrist: [0.335, 0.225, -0.085], from: "thorax", pole: [0.15, -1, -0.55], palm: [0, 0, 1], bend: 18, grip: 0.9 };
const squatLeg: Pose["leg"] = { ankle: [0.16, FLOOR, 0], pole: [0.42, 0.1, 1] };
const backSquat: Motion = {
  poses: [
    { ...stand, lean: 4, arm: barArms, leg: squatLeg },
    { pelvis: [0, 0.43, -0.25], lean: 38, lumbar: 2, neck: -12, head: -8, arm: barArms, leg: squatLeg },
  ],
  phases: [lower(1, 2.2), hold(1, 0.3), lift(0, 1.4), hold(0, 0.5, "Breathe")],
  props: [{ kind: "barbell", at: "back" }], track: "pelvis", view: [58, 8],
};
const gobletArm: Pose["arm"] = { wrist: [0.062, 0.135, 0.235], from: "thorax", pole: [0.3, -1, 0.05], palm: [-1, 0.5, -0.2], bend: 30, grip: 0.45 };
const gobletSquat: Motion = {
  poses: [
    { ...stand, lean: 1, arm: gobletArm, leg: squatLeg },
    { pelvis: [0, 0.41, -0.2], lean: 24, lumbar: 2, neck: -8, head: -5, arm: gobletArm, leg: squatLeg },
  ],
  phases: [lower(1), hold(1, 0.4), lift(0, 1.3), hold(0, 0.4, "Breathe")],
  props: [{ kind: "dumbbell", at: "between" }], track: "pelvis", view: [50, 7],
};
const strapArm: Pose["arm"] = { wrist: [0.115, 0.15, 0.16], from: "thorax", pole: [0.45, -1, 0], palm: [-0.2, 0, -1], grip: 1 };
const slowSquat: Motion = {
  poses: [
    { ...stand, lean: 3, arm: strapArm, leg: squatLeg },
    { pelvis: [0, 0.43, -0.23], lean: 33, lumbar: 2, neck: -10, head: -7, arm: strapArm, leg: squatLeg },
  ],
  phases: [lower(1, 4), hold(1, 1), lift(0, 1.4), hold(0, 0.4, "Breathe")],
  props: [{ kind: "backpack" }], track: "pelvis", view: [66, 7],
};
const sledArm: Pose["arm"] = { wrist: [0.28, 0.4, -0.06], from: "world", pole: [0.6, 0.2, -1], palm: [-1, 0, 0], grip: 1 };
const legPress: Motion = {
  poses: [
    { pelvis: [0, 0.36, 0], lean: -56, neck: 18, head: 10, arm: sledArm, leg: { ankle: [0.13, 0.905, 0.555], pole: [0.15, 1, -0.5], pitch: -118, yaw: 0 } },
    { pelvis: [0, 0.36, 0], lean: -56, neck: 18, head: 10, arm: sledArm, leg: { ankle: [0.13, 0.71, 0.46], pole: [0.35, 1, -0.7], pitch: -118, yaw: 0 } },
  ],
  phases: [lower(1), hold(1, 0.3), { name: "Press", to: 0, seconds: 1.4 }, hold(0, 0.4, "Breathe")],
  props: [{ kind: "bench", at: [0, 0.36, -0.36], tilt: 34, length: 0.95 }, { kind: "box", at: [0, 0.14, 0.04], size: [0.44, 0.2, 0.32] }, { kind: "plate" }], track: "ankleL", view: [84, 6],
};

/* Single leg */
const onBox: Pose["leg"] = { ankle: [0.09, FLOOR + 0.36, 0.33], pole: [0.1, 0.2, 1] };
const stepUp: Motion = {
  poses: [
    { ...stand, pelvis: [0, 0.862, 0.08], lean: 14, leg: onBox, legR: { ankle: onToes(0.09, 0, 0.1, 12), pitch: 12, toes: 12 } },
    { ...stand, pelvis: [0.02, 1.225, 0.31], lean: 5, leg: onBox, legR: { ankle: [0.09, 0.46, 0.08], pitch: 24, toes: 0 } },
    { ...stand, pelvis: [0, 1.243, 0.33], lean: 0, leg: onBox, legR: { ankle: [0.09, FLOOR + 0.36, 0.33], pitch: 0, toes: 0 } },
  ],
  phases: [{ name: "Drive up", to: 1, seconds: 1.1 }, { name: "Stand tall", to: 2, seconds: 0.5 }, hold(2, 0.4), { name: "Step back", to: 1, seconds: 0.6 }, lower(0, 1.6)],
  props: [{ kind: "box", at: [0, 0.18, 0.41], size: [0.62, 0.36, 0.4] }], track: "pelvis", view: [78, 7],
};
const splitLeg: Pose["leg"] = { ankle: [0.1, FLOOR, 0.3], pole: [0.08, 0.1, 1] };
const splitRear: Partial<Pose["leg"]> = { ankle: [0.1, 0.52, -0.5], pole: [0.05, -1, 0.55], point: 46 };
const splitSquat: Motion = {
  poses: [
    { ...stand, pelvis: [0, 0.81, 0.05], lean: 13, leg: splitLeg, legR: splitRear },
    { ...stand, pelvis: [0, 0.505, 0.0], lean: 26, neck: -8, head: -4, leg: splitLeg, legR: splitRear },
  ],
  phases: [lower(1), hold(1, 0.4), lift(0, 1.3), hold(0, 0.4, "Breathe")],
  props: [{ kind: "bench", at: [0, 0.43, -0.63], length: 0.34, width: 1.0 }], track: "pelvis", view: [82, 6],
};

/* Hinge */
const hingeLeg: Pose["leg"] = { ankle: [0.11, FLOOR, 0], pole: [0.15, 0, 1] };
const hinge: Motion = {
  poses: [
    { ...stand, leg: hingeLeg, arm: { ...HANG, wrist: [0.03, -0.505, 0.1], pole: [0.5, 0, -1], palm: [0, 0, -1] } },
    { pelvis: [0, 0.835, -0.185], lean: 74, neck: -12, head: -8, leg: hingeLeg, arm: { ...HANG, wrist: [0.03, -0.5, -0.12], pole: [0.5, 0, -1], palm: [0, 0, -1] } },
  ],
  phases: [lower(1, 2.4), hold(1, 0.3), lift(0, 1.4), hold(0, 0.4, "Breathe")],
  props: [{ kind: "barbell", at: "hands" }], track: "hands", view: [84, 6],
};
const oneLeg: Pose["leg"] = { ankle: [0.06, FLOOR, 0], pole: [0.05, 0, 1] };
const singleHinge: Motion = {
  poses: [
    { ...stand, pelvis: [0.05, 0.882, 0], lean: 3, arm: { ...HANG, wrist: [0.04, -0.5, 0.03], pole: [0.4, 0, -1], turn: 90 }, leg: oneLeg, legR: { ankle: undefined, dir: [0, -1, -0.06], knee: 10, pole: [0, 0, 1], point: 12 } },
    { pelvis: [0.05, 0.855, -0.13], lean: 76, neck: -10, head: -6, arm: { ...HANG, wrist: [0, -0.5, -0.02], pole: [0.4, 0, -1], turn: 90 }, leg: oneLeg, legR: { ankle: undefined, dir: [0, -0.2, -1], knee: 10, pole: [0, -1, 0.1], point: 25 } },
  ],
  phases: [lower(1, 2.4), hold(1, 0.3), lift(0, 1.5), hold(0, 0.4, "Breathe")],
  props: [{ kind: "dumbbell", at: "handR" }], track: "handR", view: [96, 6],
};

/* Hip bridge */
const thrustLeg: Pose["leg"] = { ankle: [0.15, FLOOR, 0.5], pole: [0.25, 1, 0.45], yaw: 12 };
const thrustLow: Pose = { pelvis: [0, 0.25, 0.08], lean: -60, neck: 18, head: 10, arm: { wrist: [0.23, 0.33, 0.1], pole: [1, -0.3, -0.4], palm: [0, -1, 0.3], grip: 1 }, leg: thrustLeg };
const thrustHigh: Pose = { pelvis: [0, 0.5, 0.11], lean: -88, neck: 24, head: 14, arm: { wrist: [0.23, 0.595, 0.09], pole: [1, -0.6, -0.2], palm: [0, -1, 0.3], grip: 1 }, leg: thrustLeg };
const THRUST_PHASES: Phase[] = [{ name: "Drive up", to: 1, seconds: 1.1 }, hold(1, 0.8, "Squeeze"), lower(0, 1.8), hold(0, 0.3)];
const hipThrust: Motion = {
  poses: [thrustLow, thrustHigh], phases: THRUST_PHASES,
  props: [{ kind: "bench", at: [0, 0.4, -0.5], length: 0.36, width: 1.1 }, { kind: "barbell", at: "hips" }], track: "pelvis", view: [84, 7],
};
const benchArm: Pose["arm"] = { wrist: [0.5, 0.44, -0.4], pole: [0.3, -1, 0.5], palm: [0, -1, 0], grip: 0.1 };
const singleThrust: Motion = {
  poses: [
    { ...thrustLow, arm: benchArm, legR: { ankle: undefined, dir: [0.1, 0.75, 1], knee: 80, pole: [0, 1, -0.6], point: 5 } },
    { ...thrustHigh, arm: benchArm, legR: { ankle: undefined, dir: [0.1, 1.1, 0.7], knee: 80, pole: [0, 1, -0.8], point: 5 } },
  ],
  phases: THRUST_PHASES,
  props: [{ kind: "bench", at: [0, 0.4, -0.5], length: 0.36, width: 1.3 }], track: "pelvis", view: [96, 7],
};

/* Knee flexion */
const sitArm: Pose["arm"] = { wrist: [0.27, 0.68, 0.1], pole: [0.5, -0.2, -1], turn: 90, grip: 1 };
const curlSeat = (knee: number): Pose => ({ pelvis: [0, 0.62, 0], lean: -14, neck: 6, head: 4, arm: sitArm, leg: { dir: [0.05, 0.02, 1], knee, pole: [0, 1, 0], point: -6 } });
const legCurl: Motion = {
  poses: [curlSeat(12), curlSeat(108)],
  phases: [{ name: "Curl", to: 1, seconds: 1.2 }, hold(1, 0.5, "Squeeze"), { name: "Return", to: 0, seconds: 2.2 }, hold(0, 0.3)],
  props: [{ kind: "bench", at: [0, 0.525, 0.12], length: 0.5, width: 0.46 }, { kind: "bench", at: [0, 0.86, -0.19], tilt: 76, length: 0.72, width: 0.4 }, { kind: "roller" }], track: "ankleL", view: [84, 5],
};
const floorArm: Pose["arm"] = { wrist: [0.32, 0.045, -0.06], pole: [1, 0.15, -0.3], palm: [0, -1, 0], grip: 0.1 };
const slideCurl: Motion = {
  poses: [
    { pelvis: [0, 0.19, 0], lean: -100, neck: 6, head: 4, arm: floorArm, leg: { ankle: [0.1, 0.06, 0.745], pole: [0.05, 1, 0.1], pitch: -68, yaw: 0 } },
    { pelvis: [0, 0.3, 0.02], lean: -112, neck: 10, head: 8, arm: floorArm, leg: { ankle: [0.1, 0.06, 0.36], pole: [0.05, 1, 0.2], pitch: -30, yaw: 0 } },
  ],
  phases: [{ name: "Pull in", to: 1, seconds: 1.4 }, hold(1, 0.4, "Squeeze"), { name: "Slide out", to: 0, seconds: 2.4 }, hold(0, 0.2)],
  props: [{ kind: "mat", at: [0, 0, -0.25], length: 1.1 }, { kind: "sliders" }], track: "ankleL", view: [82, 9],
};

/* Horizontal press */
const benchLeg: Pose["leg"] = { ankle: [0.24, FLOOR, 0.33], pole: [0.35, 1, 0.8], yaw: 16 };
const pressPoses = (lean: number, pelvis: V3, bottom: V3, top: V3, bottomPole: V3, leg = benchLeg): Pose[] => {
  const base = { pelvis, lean, neck: 4, head: 2, reach: -8, leg };
  return [
    { ...base, arm: { ...HANG, wrist: top, pole: [1, -0.5, 0.5], palm: [0, 0, 1] } },
    { ...base, arm: { ...HANG, wrist: bottom, pole: bottomPole, palm: [0, 0, 1] } },
  ];
};
const PRESS_PHASES: Phase[] = [lower(1, 2), hold(1, 0.3), { name: "Press", to: 0, seconds: 1.2 }, hold(0, 0.4, "Breathe")];
const PUSH_PHASES = PRESS_PHASES.map((p) => (p.name === "Press" ? { ...p, name: "Push" } : p));
const benchPress: Motion = {
  poses: pressPoses(-90, [0, 0.535, 0.02], [0.17, 0.175, 0.13], [0.02, 0.505, 0.03], [1, -1, 0.55]), phases: PRESS_PHASES,
  props: [{ kind: "bench", at: [0, 0.42, -0.32], length: 1.15 }, { kind: "dumbbell", at: "hands" }], track: "handL", view: [52, 16],
};
const inclinePress: Motion = {
  poses: pressPoses(-60, [0, 0.535, 0.02], [0.17, 0.17, 0.1], [0.02, 0.505, 0.04], [1, -1, 0.2]), phases: PRESS_PHASES,
  props: [{ kind: "bench", at: [0, 0.42, 0.06], length: 0.4 }, { kind: "bench", at: [0, 0.625, -0.34], tilt: 30, length: 0.86 }, { kind: "dumbbell", at: "hands" }], track: "handL", view: [56, 10],
};
const floorPress: Motion = {
  poses: pressPoses(-90, [0, 0.115, 0], [0.19, 0.185, 0.17], [0.02, 0.505, 0.03], [1, -1, 0.8], { ankle: [0.13, FLOOR, 0.44], pole: [0.1, 1, 0.5], yaw: 6 }), phases: PRESS_PHASES,
  props: [{ kind: "mat", at: [0, 0, -0.3], length: 1.5 }, { kind: "dumbbell", at: "hands" }], track: "handL", view: [54, 18],
};
const planted = (x: number, z: number, y = 0.045): Pose["arm"] => ({ wrist: [x, y, z], pole: [0.8, 0.2, -1], palm: [0, 0, -1], bend: 78, grip: 0 });
const pushUp: Motion = {
  poses: [
    { pelvis: [0, 0.395, 0.08], lean: 72, neck: -8, head: -6, reach: 6, arm: planted(0.25, 0.52), leg: { ankle: [0.09, 0.135, -0.695], pole: [0, -1, 0.4], pitch: 74, toes: 66, yaw: 0 } },
    { pelvis: [0, 0.185, 0.115], lean: 87, neck: -10, head: -8, reach: -6, arm: planted(0.25, 0.52), leg: { ankle: [0.09, 0.135, -0.695], pole: [0, -1, 0.2], pitch: 88, toes: 66, yaw: 0 } },
  ],
  phases: PUSH_PHASES, props: [{ kind: "mat", length: 1.9 }], track: "pelvis", view: [74, 9],
};
const feetRaised: Motion = {
  poses: [
    { pelvis: [0, 0.53, 0.105], lean: 87, neck: -10, head: -8, reach: 6, arm: planted(0.25, 0.58), leg: { ankle: [0.09, 0.495, -0.7], pole: [0, -1, 0.2], pitch: 86, toes: 66, yaw: 0 } },
    { pelvis: [0, 0.34, 0.09], lean: 101, neck: -14, head: -10, reach: -6, arm: planted(0.25, 0.58), leg: { ankle: [0.09, 0.495, -0.7], pole: [0, -1, 0], pitch: 98, toes: 66, yaw: 0 } },
  ],
  phases: PUSH_PHASES,
  props: [{ kind: "box", at: [0, 0.18, -0.76], size: [0.7, 0.36, 0.36] }, { kind: "mat", at: [0, 0, 0.35], length: 1.0 }], track: "pelvis", view: [76, 8],
};

/* Vertical press */
const seat: Pose["leg"] = { ankle: [0.2, FLOOR, 0.36], pole: [0.35, 0.8, 1], yaw: 14 };
const seated: Omit<Pose, "arm"> = { pelvis: [0, 0.55, 0], lean: -7, neck: 2, head: 2, leg: seat };
const shoulderPress: Motion = {
  poses: [
    { ...seated, arm: { ...HANG, wrist: [0.18, 0.075, 0.04], pole: [0.8, -1, 0.15], palm: [0, 0, 1] } },
    { ...seated, arm: { ...HANG, wrist: [0.045, 0.51, 0.01], pole: [1, -0.3, 0.2], palm: [0, 0, 1] } },
  ],
  phases: [{ name: "Press", to: 1, seconds: 1.3 }, hold(1, 0.3), lower(0, 2), hold(0, 0.3)],
  props: [{ kind: "bench", at: [0, 0.44, 0.06], length: 0.46 }, { kind: "bench", at: [0, 0.8, -0.17], tilt: 82, length: 0.72 }, { kind: "dumbbell", at: "hands" }], track: "handL", view: [32, 6],
};
const pikeArm: Pose["arm"] = { ...planted(0.22, 0.58), pole: [1, 0.2, -0.6] };
const pikePushUp: Motion = {
  poses: [
    { pelvis: [0, 0.8, -0.06], lean: 140, neck: 6, head: 4, arm: pikeArm, leg: { ankle: [0.1, 0.15, -0.51], pole: [0, 0.2, 1], pitch: 48, toes: 44, yaw: 0 } },
    { pelvis: [0, 0.725, 0.03], lean: 150, neck: 2, head: 0, arm: pikeArm, leg: { ankle: [0.1, 0.15, -0.51], pole: [0, 0.2, 1], pitch: 54, toes: 48, yaw: 0 } },
  ],
  phases: PUSH_PHASES, props: [{ kind: "mat", length: 1.7 }], track: "pelvis", view: [78, 6],
};

/* Pulls */
const rowLeg: Pose["leg"] = { ankle: [0.11, 0.36, 0.71], pole: [0.12, 1, 0.1], pitch: -72, yaw: 0 };
const cableRow: Motion = {
  poses: [
    { pelvis: [0, 0.4, 0], lean: 10, neck: -4, head: -3, reach: 12, leg: rowLeg, arm: { ...HANG, wrist: [-0.09, -0.15, 0.475], pole: [0.4, -0.6, -1], palm: [-1, 0, 0] } },
    { pelvis: [0, 0.4, 0], lean: -4, neck: 1, reach: -14, leg: rowLeg, arm: { ...HANG, wrist: [-0.07, -0.26, 0.15], pole: [0.35, -0.5, -1], palm: [-1, 0, 0] } },
  ],
  phases: [{ name: "Pull", to: 1, seconds: 1.2 }, hold(1, 0.5, "Squeeze"), { name: "Reach", to: 0, seconds: 2 }, hold(0, 0.3)],
  props: [{ kind: "bench", at: [0, 0.29, 0.02], length: 0.5 }, { kind: "box", at: [0, 0.33, 0.8], size: [0.5, 0.36, 0.04] }, { kind: "cable", from: [0, 0.62, 1.35], handle: "row" }], track: "hands", view: [80, 7],
};
const oneArmBase: Omit<Pose, "arm"> = { pelvis: [0, 0.8, -0.2], lean: 70, neck: -10, head: -6, leg: { ankle: [0.15, FLOOR, -0.32], pole: [0.12, 0.1, 1] }, legR: { ankle: [0.12, FLOOR, 0] } };
const support: Partial<Pose["arm"]> = { from: "world", wrist: [0.2, 0.505, 0.36], pole: [0.6, 0, -1], turn: 172, bend: 78, grip: 0 };
const oneArmRow: Motion = {
  poses: [
    { ...oneArmBase, arm: { ...HANG, wrist: [0, -0.505, 0.02], pole: [0.3, 0, -1], turn: 90 }, armR: support },
    { ...oneArmBase, turn: 4, arm: { ...HANG, wrist: [0.05, -0.12, -0.17], pole: [0.25, 0.7, -1], turn: 90 }, armR: support },
  ],
  phases: [{ name: "Row", to: 1, seconds: 1.1 }, hold(1, 0.4, "Squeeze"), lower(0, 1.9), hold(0, 0.2)],
  props: [{ kind: "bench", at: [-0.2, 0.42, 0.5], length: 0.9, width: 0.3 }, { kind: "dumbbell", at: "handL" }], track: "handL", view: [62, 9],
};
const barGrip: V3 = [0.24, 0.8, -0.44];
const tableRow: Motion = {
  poses: [
    { pelvis: [0, 0.255, -0.02], lean: -78, neck: 6, head: 4, reach: 8, arm: { wrist: barGrip, pole: [0.8, -0.7, 0.5], palm: [0, 0, 1], grip: 1 }, leg: { ankle: [0.1, 0.075, 0.775], pole: [0, 1, 0.2], pitch: -58, yaw: 0 } },
    { pelvis: [0, 0.425, 0.035], lean: -65.5, neck: 8, head: 4, reach: -12, arm: { wrist: barGrip, pole: [0.8, -0.8, 0.4], palm: [0, 0, 1], grip: 1 }, leg: { ankle: [0.1, 0.075, 0.775], pole: [0, 1, 0.3], pitch: -46, yaw: 0 } },
  ],
  phases: [{ name: "Pull", to: 1, seconds: 1.2 }, hold(1, 0.4, "Squeeze"), lower(0, 2), hold(0, 0.3)],
  props: [{ kind: "bar", y: 0.885, z: -0.44, width: 1.1, posts: true }], track: "pelvis", view: [70, 9],
};
const chestRowBase: Omit<Pose, "arm"> = { pelvis: [0, 0.65, -0.2], lean: 60, neck: -8, head: -6, leg: { ankle: onToes(0.17, 0, -0.46, 32), pole: [0.15, -0.3, 1], pitch: 32, toes: 30, yaw: 8 } };
const chestRow: Motion = {
  poses: [
    { ...chestRowBase, reach: 10, arm: { ...HANG, wrist: [0.03, -0.505, 0], pole: [0.5, 0, -1], turn: 100 } },
    { ...chestRowBase, reach: -12, arm: { ...HANG, wrist: [0.12, -0.15, -0.13], pole: [0.55, 0.6, -1], turn: 100 } },
  ],
  phases: [{ name: "Row", to: 1, seconds: 1.1 }, hold(1, 0.5, "Squeeze"), lower(0, 1.9), hold(0, 0.2)],
  props: [{ kind: "bench", at: [0, 0.69, 0.13], tilt: -30, length: 0.92, width: 0.27 }, { kind: "dumbbell", at: "hands" }], track: "handL", view: [66, 8],
};
const pulldown: Motion = {
  poses: [
    { ...seated, neck: 0, head: -4, shrug: 4, arm: { ...HANG, wrist: [0.17, 0.475, 0.09], pole: [0.8, -0.6, 0.2], palm: [0, 0, 1] } },
    { ...seated, lean: -15, neck: 4, head: 0, shrug: -4, reach: -8, arm: { ...HANG, wrist: [0.17, 0.045, 0.16], pole: [0.55, -1, -0.35], palm: [0, 0, 1] } },
  ],
  phases: [{ name: "Pull down", to: 1, seconds: 1.3 }, hold(1, 0.4, "Squeeze"), { name: "Return", to: 0, seconds: 2.2 }, hold(0, 0.3)],
  props: [{ kind: "bench", at: [0, 0.44, 0.06], length: 0.44 }, { kind: "cable", from: [0, 2.15, 0.14], handle: "bar" }], track: "hands", view: [205, 6],
};
const hangGrip: V3 = [0.29, 2.1, 0.08];
const pullUp: Motion = {
  poses: [
    { pelvis: [0, 1.12, 0], lean: 0, neck: -4, head: -4, shrug: 5, arm: { wrist: hangGrip, pole: [0.8, -0.6, 0.3], palm: [0, 0, 1], grip: 1 }, leg: { dir: [0.06, -1, 0.06], knee: 14, pole: [0, 0, 1], point: 28 } },
    { pelvis: [0, 1.52, -0.05], lean: -5, neck: -4, head: -4, shrug: -4, reach: -6, arm: { wrist: hangGrip, pole: [0.6, -1, -0.15], palm: [0, 0, 1], grip: 1 }, leg: { dir: [0.06, -1, 0.14], knee: 28, pole: [0, 0, 1], point: 28 } },
  ],
  phases: [{ name: "Pull up", to: 1, seconds: 1.5 }, hold(1, 0.3), lower(0, 2.4), hold(0, 0.4, "Hang")],
  props: [{ kind: "bar", y: 2.185, z: 0.08, width: 1.2 }, { kind: "band", from: [0, 2.185, 0.08] }], track: "pelvis", view: [206, 2],
};

/* Shoulder raise */
const lateralRaise: Motion = {
  poses: [
    { ...stand, lean: 4, arm: { dir: [0.16, -1, 0.06], elbow: 14, pole: [0.25, 0, -1], turn: 90, grip: 1 } },
    { ...stand, lean: 4, arm: { dir: [1, -0.1, 0.2], elbow: 14, pole: [0.1, 0.35, -1], turn: 100, grip: 1 } },
  ],
  phases: [{ name: "Raise", to: 1, seconds: 1.2 }, hold(1, 0.3), lower(0, 2), hold(0, 0.2)],
  props: [{ kind: "dumbbell", at: "hands" }], track: "handL", view: [18, 5],
};
const facePull: Motion = {
  poses: [
    { ...stand, lean: -2, reach: 10, arm: { ...HANG, wrist: [-0.1, 0.12, 0.475], pole: [1, -0.25, -0.2], palm: [-0.4, -1, 0] } },
    { ...stand, lean: -4, reach: -12, arm: { ...HANG, wrist: [0.1, 0.2, 0.09], pole: [1, -0.1, -0.45], palm: [-0.7, 0, 0.7] } },
  ],
  phases: [{ name: "Pull", to: 1, seconds: 1.2 }, hold(1, 0.6, "Squeeze"), { name: "Return", to: 0, seconds: 1.8 }, hold(0, 0.2)],
  props: [{ kind: "cable", from: [0, 1.55, 1.25], handle: "rope" }], track: "handL", view: [138, 8],
};
const flyBase: Omit<Pose, "arm"> = { pelvis: [0, 0.835, -0.185], lean: 74, neck: -10, head: -6, leg: hingeLeg };
const reverseFly: Motion = {
  poses: [
    { ...flyBase, reach: 10, arm: { dir: [0.06, -1, 0.05], elbow: 16, pole: [1, 0, -0.3], palm: [-1, 0, 0], grip: 1 } },
    { ...flyBase, reach: -14, arm: { dir: [1, 0.02, 0.12], elbow: 16, pole: [0, 1, -0.25], palm: [0, -1, 0], grip: 1 } },
  ],
  phases: [{ name: "Open", to: 1, seconds: 1.2 }, hold(1, 0.4, "Squeeze"), lower(0, 1.9), hold(0, 0.2)],
  props: [{ kind: "dumbbell", at: "hands" }], track: "handL", view: [28, 12],
};
const prone: Omit<Pose, "arm"> = { pelvis: [0, 0.105, -0.25], lean: 84, neck: 4, head: 4, leg: { dir: [0.08, 0, -1], knee: 3, pole: [0, -1, 0], point: 48 } };
const yRaise: Motion = {
  poses: [
    { ...prone, arm: { dir: [0.62, -0.12, 1], elbow: 5, pole: [1, -0.2, -0.5], turn: 45, grip: 0.1 } },
    { ...prone, thorax: -5, neck: 2, head: 2, reach: -8, arm: { dir: [0.62, 0.2, 1], elbow: 5, pole: [1, -0.2, -0.5], turn: 45, grip: 0.1 } },
  ],
  phases: [{ name: "Raise", to: 1, seconds: 1.2 }, hold(1, 0.8, "Hold"), lower(0, 1.6), hold(0, 0.3)],
  props: [{ kind: "mat", length: 2.1 }], track: "handL", view: [58, 24],
};

/* Arms */
const curl: Motion = {
  poses: [
    { ...stand, arm: { dir: [0.14, -1, 0], elbow: 6, pole: [0.02, 0, -1], turn: 8, grip: 1 } },
    { ...stand, arm: { dir: [0.14, -1, 0.1], elbow: 134, pole: [0.02, 0, -1], turn: 8, grip: 1 } },
  ],
  phases: [{ name: "Curl", to: 1, seconds: 1.2 }, hold(1, 0.3, "Squeeze"), lower(0, 2.2), hold(0, 0.2)],
  props: [{ kind: "dumbbell", at: "hands" }], track: "handL", view: [48, 5],
};
const overhead: Motion = {
  poses: [
    { ...stand, lean: 1, arm: { ...HANG, wrist: [-0.115, 0.495, 0.02], pole: [0.45, 0.2, 1], palm: [-0.6, 0.6, -0.3], grip: 0.4, bend: 22 } },
    { ...stand, lean: 1, arm: { ...HANG, wrist: [-0.11, 0.2, -0.17], pole: [0.4, 1, 0.75], palm: [-0.8, 0, 0.5], grip: 0.4, bend: 22 } },
  ],
  phases: [lower(1, 2), hold(1, 0.4), { name: "Extend", to: 0, seconds: 1.3 }, hold(0, 0.2)],
  props: [{ kind: "dumbbell", at: "between" }], track: "hands", view: [72, 4],
};

/* Lower leg */
const calf = (pitch: number): Pose => {
  const ankle = onToes(0.09, 0.12, 0.1, pitch);
  return { ...stand, pelvis: [0, ankle[1] + 0.815, 0.03], leg: { ankle, pole: [0.1, 0, 1], pitch, toes: Math.max(0, pitch) } };
};
const calfRaise: Motion = {
  poses: [calf(-16), calf(34)],
  phases: [{ name: "Rise", to: 1, seconds: 1.2 }, hold(1, 0.7, "Squeeze"), lower(0, 2.2), hold(0, 0.4, "Stretch")],
  props: [{ kind: "box", at: [0, 0.06, 0.24], size: [0.6, 0.12, 0.34] }], track: "ankleL", view: [100, 4],
};

/* Trunk, carry, impact */
const plankPose = (y: number, thorax: number): Pose => ({
  pelvis: [0, 0.27 + y, 0.02], lean: 83, thorax, neck: -4, head: -4, reach: 6,
  arm: { wrist: [0.15, 0.05, 0.76], pole: [0.1, -1, -0.6], palm: [-1, 0, 0], grip: 0.7 },
  leg: { ankle: [0.09, 0.14, -0.79], pole: [0, -1, 0.2], pitch: 80, toes: 66, yaw: 0 },
});
const plank: Motion = {
  poses: [plankPose(0, 0), plankPose(0.006, 1.5)],
  phases: [{ name: "Hold, breathe in", to: 1, seconds: 2 }, { name: "Hold, breathe out", to: 0, seconds: 2.4 }],
  props: [{ kind: "mat", length: 1.9 }], track: "pelvis", view: [78, 9],
};
const bugArm: Pose["arm"] = { dir: [0.02, 1, 0.05], elbow: 4, pole: [0.6, 0, 1], turn: 90, grip: 0.1 };
const bugLeg: Pose["leg"] = { dir: [0.05, 1, 0.04], knee: 88, pole: [0, 0, -1], point: 8 };
const bugBase = { pelvis: [0, 0.11, 0] as V3, lean: -90, neck: 4, head: 4 };
const reachArm: Pose["arm"] = { dir: [0.18, 0.24, -1], elbow: 4, pole: [0.6, 0.8, 0.2], turn: 90, grip: 0.1 };
const reachLeg: Pose["leg"] = { dir: [0.05, 0.16, 1], knee: 6, pole: [0, 1, -0.15], point: 8 };
const deadBug: Motion = {
  poses: [
    { ...bugBase, arm: bugArm, armR: bugArm, leg: bugLeg, legR: bugLeg },
    { ...bugBase, arm: bugArm, armR: reachArm, leg: reachLeg, legR: bugLeg },
    { ...bugBase, arm: reachArm, armR: bugArm, leg: bugLeg, legR: reachLeg },
  ],
  phases: [{ name: "Reach, right arm and left leg", to: 1, seconds: 2 }, { name: "Return", to: 0, seconds: 1.4 }, { name: "Reach, left arm and right leg", to: 2, seconds: 2 }, { name: "Return", to: 0, seconds: 1.4 }],
  props: [{ kind: "mat", length: 2.0 }], track: "ankleL", view: [68, 16],
};
const carryArm: Pose["arm"] = { ...HANG, wrist: [0.06, -0.5, 0.01], pole: [0.3, 0, -1], turn: 90 };
const front: Pose["leg"] = { ankle: [0.08, 0.078, 0.29], pole: [0.08, 0, 1], pitch: -12, toes: 0 };
const rear: Pose["leg"] = { ankle: onToes(0.08, 0, -0.2, 38), pole: [0.08, 0, 1], pitch: 38, toes: 36 };
const under: Pose["leg"] = { ankle: [0.08, FLOOR, 0.02], pole: [0.08, 0, 1], pitch: 0, toes: 0 };
const swing: Pose["leg"] = { ankle: [0.08, 0.2, -0.05], pole: [0.08, 0, 1], pitch: 22, toes: 0 };
const carry: Motion = {
  poses: [
    { pelvis: [0, 0.848, 0], lean: 3, arm: carryArm, leg: front, legR: rear },
    { pelvis: [0.02, 0.88, 0.02], lean: 3, arm: carryArm, leg: under, legR: swing },
    { pelvis: [0, 0.848, 0], lean: 3, arm: carryArm, leg: rear, legR: front },
    { pelvis: [-0.02, 0.88, 0.02], lean: 3, arm: carryArm, leg: swing, legR: under },
  ],
  phases: [{ name: "Left step", to: 1, seconds: 0.45 }, { name: "Left step", to: 2, seconds: 0.45 }, { name: "Right step", to: 3, seconds: 0.45 }, { name: "Right step", to: 0, seconds: 0.45 }],
  props: [{ kind: "dumbbell", at: "hands" }], track: "ankleL", view: [40, 5],
};
const hopArm = (y: number): Pose["arm"] => ({ dir: [0.3, -1, y], elbow: 70, pole: [0.2, 0, -1], turn: 90, grip: 0.6 });
const hops: Motion = {
  poses: [
    { ...stand, pelvis: [0, 0.845, -0.02], lean: 7, arm: hopArm(-0.1), leg: { ankle: [0.1, FLOOR, 0], pole: [0.15, 0, 1], pitch: 0, toes: 0 } },
    { ...stand, pelvis: [0, 0.985, 0], lean: 3, arm: hopArm(0.25), leg: { ankle: [0.1, 0.178, -0.02], pole: [0.15, 0, 1], pitch: 32, toes: 6 } },
  ],
  phases: [{ name: "Spring", to: 1, seconds: 0.3 }, { name: "Land softly", to: 0, seconds: 0.32 }, hold(0, 0.12, "Reset")],
  props: [], track: "pelvis", view: [46, 5],
};

export const MOTIONS: Record<string, Motion> = {
  "back-squat": backSquat, "goblet-squat": gobletSquat, "slow-squat": slowSquat, "leg-press": legPress, "step-up": stepUp, "split-squat": splitSquat,
  "romanian-deadlift": hinge, "single-leg-rdl": singleHinge, "hip-thrust": hipThrust, "single-leg-hip-thrust": singleThrust,
  "seated-leg-curl": legCurl, "sliding-leg-curl": slideCurl,
  "dumbbell-bench-press": benchPress, "floor-press": floorPress, "push-up": pushUp, "incline-dumbbell-press": inclinePress, "feet-raised-push-up": feetRaised,
  "dumbbell-shoulder-press": shoulderPress, "pike-push-up": pikePushUp,
  "seated-cable-row": cableRow, "one-arm-row": oneArmRow, "table-row": tableRow, "chest-supported-row": chestRow,
  "lat-pulldown": pulldown, "assisted-pull-up": pullUp,
  "lateral-raise": lateralRaise, "face-pull": facePull, "reverse-fly": reverseFly, "prone-y-raise": yRaise,
  "dumbbell-curl": curl, "overhead-triceps-extension": overhead,
  "calf-raise": calfRaise, plank, "dead-bug": deadBug, "farmers-carry": carry, "low-hops": hops,
};
