"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { CapsuleGeometry, CatmullRomCurve3, ExtrudeGeometry, IcosahedronGeometry, InstancedMesh, MathUtils, Object3D, Quaternion, Shape as Outline, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { CalloutLayer, Callouts, type Callout } from "@/components/body/callouts";
import type { Actor, Place, Process, Shape } from "@/data/processes";
import { objectMaterial } from "@/three/materials";
import { Stage, useSmallDevice } from "@/three/stage";

/** Position in steps. It lives outside React, so playing does not re-render the page. */
export interface Clock { at: number; to: number; playing: boolean; redraw?: () => void; onDone?: () => void }

const FINGERS = [-0.95, -0.57, -0.19, 0.19, 0.57, 0.95], FACE = 0.3, LEFT = -1.2, RIGHT = 1.2;
const noise = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- the still parts, cut open towards the viewer ---------- */

function tissue(setting: Process["setting"]): BufferGeometry {
  const o = new Outline();
  o.moveTo(LEFT, 0);
  if (setting === "muscle") { o.lineTo(LEFT, 0.42); o.lineTo(RIGHT, 0.42); }
  else if (setting === "large intestine") {
    o.lineTo(LEFT, 0.78);
    for (let i = 0; i < 6; i++) { const x = LEFT + i * 0.4; o.bezierCurveTo(x + 0.05, 0.9, x + 0.35, 0.9, x + 0.4, 0.78); }
  } else {
    o.lineTo(LEFT, 0.52);
    for (const x of FINGERS) { o.lineTo(x - 0.15, 0.52); o.bezierCurveTo(x - 0.11, 0.6, x - 0.13, 0.9, x - 0.115, 1); o.bezierCurveTo(x - 0.1, 1.13, x + 0.1, 1.13, x + 0.115, 1); o.bezierCurveTo(x + 0.13, 0.9, x + 0.11, 0.6, x + 0.15, 0.52); }
    o.lineTo(RIGHT, 0.52);
  }
  o.lineTo(RIGHT, 0);
  return new ExtrudeGeometry(o, { depth: FACE * 2, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -FACE);
}

const tube = (points: [number, number][], radius: number, z = FACE + 0.012, turns = 64) => new TubeGeometry(new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, z)), false, "catmullrom", 0.3), turns, radius, 10);

function Setting({ setting }: { setting: Process["setting"] }) {
  const kit = useMemo(() => {
    const wall = objectMaterial(setting === "muscle" ? "#e6d6c0" : "#e3b7a0", "cloth"), blood = objectMaterial("#b5564a"), lymph = objectMaterial("#e9dfb6"), fibre = objectMaterial("#c58a74", "cloth"), band = objectMaterial("#a96b57");
    const parts: { shape: BufferGeometry; material: MeshStandardMaterial; name: string }[] = [{ shape: tissue(setting), material: wall, name: "wall" }];
    const add = (shape: BufferGeometry, material: MeshStandardMaterial, name: string) => parts.push({ shape, material, name });
    if (setting === "muscle") {
      add(tube([[LEFT, 0.21], [0, 0.21], [RIGHT, 0.21]], 0.1), blood, "vessel");
      // One fibre, open at the front, with the bands that give skeletal muscle its stripes.
      const o = new Outline();
      o.absarc(0, 0, 0.44, Math.PI * 0.06, Math.PI * 0.94, false);
      o.absarc(0, 0, 0.44, Math.PI * 0.94, Math.PI * 2.06, false);
      add(new ExtrudeGeometry(o, { depth: RIGHT - LEFT, bevelEnabled: false, curveSegments: 40 }).rotateY(Math.PI / 2).scale(1, 1, 0.6).translate(LEFT, 0.95, 0), fibre, "fibre");
      for (let i = 0; i < 13; i++) add(new TorusGeometry(0.442, 0.007, 6, 60).rotateY(Math.PI / 2).scale(1, 1, 0.6).translate(LEFT + 0.12 + i * 0.163, 0.95, 0), band, "band");
    } else {
      add(tube([[LEFT, 0.24], [-0.4, 0.26], [0.4, 0.23], [RIGHT, 0.25]], 0.07), blood, "vessel");
      if (setting === "small intestine") {
        add(tube([[LEFT, 0.08], [RIGHT, 0.08]], 0.034), lymph, "lymph");
        for (const x of FINGERS) {
          add(tube([[x - 0.06, 0.26], [x - 0.065, 0.6], [x - 0.06, 0.92], [x, 1], [x + 0.06, 0.92], [x + 0.065, 0.6], [x + 0.06, 0.26]], 0.013), blood, "loop");
          add(tube([[x, 0.86], [x, 0.5], [x, 0.09]], 0.018, FACE + 0.006, 24), lymph, "drain");
        }
      } else for (let i = 0; i < 6; i++) add(tube([[-1 + i * 0.4, 0.26], [-0.98 + i * 0.4, 0.5], [-1 + i * 0.4, 0.74]], 0.013, FACE + 0.012, 24), blood, "loop");
    }
    return { parts, materials: [wall, blood, lymph, fibre, band] };
  }, [setting]);
  useEffect(() => () => { kit.parts.forEach((p) => p.shape.dispose()); kit.materials.forEach((m) => m.dispose()); }, [kit]);
  return <>{kit.parts.map((p, i) => <mesh key={i} geometry={p.shape} material={p.material} receiveShadow castShadow={p.name === "wall" || p.name === "fibre"} />)}</>;
}

/* ---------- the moving parts ---------- */

const SHAPES: Record<Shape, () => BufferGeometry> = {
  bead: () => new IcosahedronGeometry(1, 3), drop: () => new IcosahedronGeometry(1, 4), gas: () => new IcosahedronGeometry(1, 4), ring: () => new TorusGeometry(0.75, 0.2, 8, 6), rod: () => new CapsuleGeometry(0.6, 1.7, 4, 10).rotateZ(Math.PI / 2),
};

function spot(place: Place, actor: Actor, i: number, setting: Process["setting"], out: Vector3): Vector3 {
  const seed = [...actor.group].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 97, a = noise(seed + i * 1.7), b = noise(seed * 2 + i * 3.1), c = noise(seed * 3 + i * 5.3);
  const finger = FINGERS[i % 6], floor = setting === "large intestine" ? 0.95 : 1.2, z = FACE + 0.07;
  const link = actor.chain ?? 1, chain = Math.floor(i / link), k = i % link, chains = Math.ceil(actor.count / link);
  switch (place) {
    case "chain": { const x0 = chains > 1 ? -0.75 + (chain / (chains - 1)) * 1.5 : 0.1 + (seed % 5) * 0.1, step = 0.052, m = k - (link - 1) / 2; return out.set(x0 + m * step, floor + 0.24 + Math.sin(k * 0.95 + chain) * 0.055 + (chain % 2) * 0.12, z + Math.cos(k * 0.8) * 0.05); }
    case "pieces": { const g = Math.floor(k / 3), x0 = -0.95 + ((chain * Math.ceil(link / 3) + g) / Math.max(1, chains * Math.ceil(link / 3) - 1)) * 1.9; return out.set(x0 + (k % 3) * 0.055, floor + 0.08 + noise(chain * 9 + g) * 0.3, z); }
    case "lumen": return out.set(-1.08 + ((i + a * 0.8) / actor.count) * 2.16, floor + 0.05 + b * 0.34, z + (c - 0.5) * 0.22);
    case "wall": return setting === "large intestine" ? out.set(-1 + (i % 6) * 0.4 + (a - 0.5) * 0.24, 0.9, z) : out.set(finger + (a - 0.5) * 0.17, 1.13, z);
    case "cell": return setting === "large intestine" ? out.set(-1 + (i % 6) * 0.4 + (a - 0.5) * 0.2, 0.62 + b * 0.14, z) : out.set(finger + (a - 0.5) * 0.13, 0.7 + b * 0.28, z);
    case "blood": return out.set(-1.05 + ((i + a * 0.5) / actor.count) * 2.15, 0.245 + (b - 0.5) * 0.06, FACE + 0.09);
    case "lymph": return out.set(-1.05 + ((i + a * 0.5) / actor.count) * 2.15, 0.08 + (b - 0.5) * 0.02, FACE + 0.055);
    case "leave": return out.set(RIGHT - 0.02 - a * 0.25, floor + 0.05 + b * 0.36, z + (c - 0.5) * 0.2);
    case "rise": return out.set(-1 + ((i + a * 0.7) / actor.count) * 2, 1.5 + b * 0.12, z);
    case "vessel": return out.set(-1.08 + ((i + a * 0.5) / actor.count) * 2.16, 0.21 + (b - 0.5) * 0.1, FACE + 0.12);
    case "fibre": return out.set(-1.05 + ((i + a * 0.6) / actor.count) * 2.1, 0.72 + b * 0.42, FACE + 0.08);
    // Nine balls. The first group fills their lower part, the second the top 30%, so an emptied store visibly shrinks.
    case "store": { const ball = i % 9, layer = Math.floor(i / 9) + (actor.group === "g2" ? 7 : 0), up = 1 - (2 * (layer + 0.5)) / 10, ring = Math.sqrt(1 - up * up), turn = layer * 2.4; return out.set(-0.98 + ball * 0.245 + Math.cos(turn) * ring * 0.062, 0.86 + (ball % 2) * 0.2 - up * 0.062, FACE + 0.05 + Math.sin(turn) * ring * 0.05); }
  }
}

function Crowd({ actor, clock, setting }: { actor: Actor; clock: Clock; setting: Process["setting"] }) {
  const mesh = useRef<InstancedMesh>(null);
  const kit = useMemo(() => {
    const material = objectMaterial(actor.color);
    material.roughness = actor.shape === "drop" || actor.shape === "gas" ? 0.28 : 0.5;
    if (actor.shape === "gas") { material.transparent = true; material.opacity = 0.72; }
    return { shape: SHAPES[actor.shape](), material };
  }, [actor]);
  useEffect(() => () => { kit.shape.dispose(); kit.material.dispose(); }, [kit]);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const { path, from = -1, to = 99 } = actor, holder = new Object3D(), a = new Vector3(), b = new Vector3(), q = new Quaternion();
    for (let i = 0; i < actor.count; i++) {
      // Each one leaves a little earlier or later than its neighbours, but all have arrived when a step ends.
      const own = clock.at, last = path.length - 1;
      let s = path.findIndex(([at]) => at > own) - 1;
      if (s < -1) s = last; else if (s < 0) s = 0;
      const [t0, p0] = path[s], [t1, p1] = path[Math.min(s + 1, last)], raw = t1 > t0 ? (own - t0) / (t1 - t0) : 1, wait = noise(i * 7.7) * 0.35;
      spot(p0, actor, i, setting, a);
      spot(p1, actor, i, setting, b);
      const k = MathUtils.smoothstep(MathUtils.clamp((raw - wait) / 0.65, 0, 1), 0, 1);
      holder.position.lerpVectors(a, b, k);
      // Small drift while it waits in the open; none when it is held in a chain or a store.
      if (p0 === "lumen" || p0 === "leave" || p0 === "rise") holder.position.add(b.set(Math.sin(own * 5 + i) * 0.018, Math.cos(own * 4 + i * 2) * 0.018, 0));
      if (actor.shape === "ring" || actor.shape === "rod") holder.quaternion.copy(q.setFromAxisAngle(a.set(0.3, 0.4, 1).normalize(), noise(i * 3.3) * 6 + own * 0.5));
      const soft = 0.18, seen = Math.min(MathUtils.clamp((own - from) / soft, 0, 1), MathUtils.clamp((to - own) / soft, 0, 1));
      holder.scale.setScalar(Math.max(0.0001, actor.size * seen));
      holder.updateMatrix();
      m.setMatrixAt(i, holder.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={mesh} args={[kit.shape, kit.material, actor.count]} castShadow frustumCulled={false} />;
}

function Ticker({ clock }: { clock: Clock }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { clock.redraw = () => invalidate(); invalidate(); return () => { clock.redraw = undefined; }; }, [clock, invalidate]);
  useFrame((_, dt) => {
    if (!clock.playing) return;
    clock.at = Math.min(clock.to, clock.at + Math.min(dt, 0.05) * 0.3);
    if (clock.at >= clock.to) { clock.playing = false; clock.onDone?.(); }
    invalidate();
  }, -1);
  return null;
}

const PLACES: Record<Process["setting"], [string, number, number][]> = {
  "small intestine": [["Inside the gut", -0.95, 1.52], ["Gut wall", 0.95, 0.72], ["Blood", -1.05, 0.25], ["Lymph", 1.05, 0.08]],
  "large intestine": [["Inside the gut", -0.95, 1.4], ["Gut wall", 0.95, 0.6], ["Blood", -1.05, 0.25]],
  muscle: [["Muscle fibre", -0.95, 1.22], ["Blood", 1.05, 0.21]],
};
const VIEW = { turn: -9, tilt: 13, distance: 3.4, aim: 0.8, width: 2.62 };

export default function ProcessScene({ process, clock, fallback }: { process: Process; clock: Clock; fallback: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), small = useSmallDevice(), { setting } = process;
  const labels = useMemo<Callout[]>(() => PLACES[setting].map(([text, x, y]) => ({ key: text, text, spots: [{ at: [x, y, FACE + 0.02], facing: [0, 0, 1] }] })), [setting]);
  return (
    <Stage className="relative h-full" view={VIEW} limits={[1.5, 4]} floor={null} loading="Drawing the process" fallback={fallback} label={`Simplified animation: ${process.name}, in the ${setting}. The steps are written beside it.`} overlay={<CalloutLayer items={labels} layer={root} />}>
      <Ticker clock={clock} />
      <Setting setting={setting} />
      {process.actors.map((a, i) => <Crowd key={`${process.id}-${i}`} actor={a} clock={clock} setting={setting} />)}
      <Callouts items={labels} layer={root} perSide={small ? 3 : 4} />
    </Stage>
  );
}
