"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BoxGeometry, BufferAttribute, CapsuleGeometry, Color, CylinderGeometry, Euler, IcosahedronGeometry, InstancedMesh, LatheGeometry, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector2, Vector3, type BufferGeometry, type Group, type MeshStandardMaterial } from "three";
import { lookOf, type Form, type Look } from "./food-looks";
import { objectMaterial } from "./materials";

/* One unit is about 30 cm. Everything is built from code: no food model is downloaded. */

const lathe = (points: [number, number][], turns = 72) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), turns);
const plateShape = () => lathe([[0, 0.012], [0.5, 0.012], [0.555, 0.02], [0.585, 0.065], [0.62, 0.07], [0.625, 0.064], [0.6, 0.055], [0.57, 0.004], [0.5, 0], [0, 0]].reverse() as [number, number][]);
const bowlShape = () => lathe([[0, 0.012], [0.085, 0.012], [0.125, 0.04], [0.145, 0.105], [0.152, 0.108], [0.156, 0.102], [0.137, 0.035], [0.09, 0], [0, 0]].reverse() as [number, number][], 48);
const glassShape = () => lathe([[0, 0.012], [0.075, 0.012], [0.09, 0.24], [0.096, 0.242], [0.099, 0.235], [0.082, 0], [0, 0]].reverse() as [number, number][], 40);
const dishShape = () => lathe([[0, 0.008], [0.055, 0.008], [0.078, 0.036], [0.084, 0.036], [0.086, 0.031], [0.062, 0], [0, 0]].reverse() as [number, number][], 36);

/** Repeatable scatter: the same meal always looks the same. */
function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (text: string) => [...text].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619), 2166136261) & 1023;

/** Pushes every point in or out by smooth waves, so nothing looks machine-made. */
function rough<T extends BufferGeometry>(geometry: T, amount: number, seed: number, scale = 14): T {
  const p = geometry.getAttribute("position"), v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * scale + seed) * Math.cos(v.z * scale * 1.3 + seed * 2) + 0.5 * Math.sin(v.y * scale * 2.1 + v.x * scale * 1.7 + seed);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function pile(shape: BufferGeometry, material: MeshStandardMaterial, tone: string, count: number, spread: number, size: number, seed: number, options: { height?: number; shift?: number; dome?: boolean } = {}) {
  const { height = 0.6, shift = 0.12, dome = false } = options, next = random(seed);
  const mesh = new InstancedMesh(shape, material, count), m = new Matrix4(), q = new Quaternion(), base = new Color(tone), color = new Color();
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt((i + 0.5) / count) * spread, a = i * 2.39996 + next() * 0.5, top = spread * height * (1 - (r / spread) ** 2);
    const y = dome ? spread * height * Math.sqrt(1 - (r / spread) ** 2) : size * 0.45 + top * (0.35 + next() * 0.65);
    q.setFromEuler(new Euler(next() * 6.3, next() * 6.3, next() * 6.3));
    const k = size * (0.82 + next() * 0.36);
    mesh.setMatrixAt(i, m.compose(new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q, new Vector3(k, k, k)));
    mesh.setColorAt(i, color.copy(base).offsetHSL((next() - 0.5) * 0.02, (next() - 0.5) * 0.1, (next() - 0.5) * shift));
  }
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Griddle bread, with browned patches painted onto the vertices. */
function bread(color: string, accent: string, seed: number) {
  const next = random(seed), rings: [number, number][] = [[0, -0.006], [0.2, -0.006], [0.237, -0.003]];
  for (let r = 0.234; r > 0; r -= 0.009) rings.push([r, 0.0075]);
  rings.push([0, 0.0075]);
  const shape = lathe(rings, 72), p = shape.getAttribute("position"), colors = new Float32Array(p.count * 3), a = new Color(color), b = new Color(accent), c = new Color();
  const spots = Array.from({ length: 18 }, () => [(next() - 0.5) * 0.42, (next() - 0.5) * 0.42, 0.018 + next() * 0.036]);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), burn = Math.max(...spots.map(([sx, sz, r]) => Math.max(0, 1 - Math.hypot(x - sx, z - sz) / r)));
    c.copy(a).lerp(b, Math.min(1, burn * 0.85 + Math.max(0, (Math.hypot(x, z) - 0.2) / 0.04) * 0.25)).toArray(colors, i * 3);
    p.setY(i, p.getY(i) + Math.sin(x * 26 + seed) * Math.cos(z * 23) * 0.0035);
  }
  shape.setAttribute("color", new BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

/** Builds everything for one ingredient, centred on where it will stand. */
function dress(root: Group, look: Look, grams: number, seed: number, steel: MeshStandardMaterial) {
  const paint = (color: string, roughness = 0.62) => { const m = objectMaterial(color); m.roughness = roughness; return m; };
  const add = (shape: BufferGeometry, material: MeshStandardMaterial, x = 0, y = 0, z = 0) => {
    const mesh = new InstancedMesh(shape, material, 1);
    mesh.setMatrixAt(0, new Matrix4().makeTranslation(x, y, z));
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };
  const amount = (per: number, least: number, most: number) => Math.round(Math.min(most, Math.max(least, grams / per)));
  const wide = (usual: number, base: number) => base * Math.min(1.35, Math.max(0.55, Math.cbrt(grams / usual)));
  const dome = (r: number, squash: number, wobble: number, scale: number) => rough(new SphereGeometry(r, 44, 18, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, squash, 1), wobble, seed, scale);

  switch (look.form) {
    case "bowl":
    case "beans": {
      add(bowlShape(), steel);
      const level = Math.min(0.094, 0.045 + grams / 1600), r = 0.112 + level * 0.24;
      add(dome(r, 0.12, 0.012, 30), paint(look.color, 0.38), 0, level, 0).castShadow = false;
      if (look.form === "beans") {
        const beans = pile(new SphereGeometry(1, 10, 8).scale(1, 0.72, 0.72), paint("#ffffff"), look.accent ?? look.color, 70, r * 0.86, 0.0165, seed, { height: 0.12, shift: 0.1 });
        beans.position.y = level - 0.002;
        root.add(beans);
      }
      break;
    }
    case "grains": {
      const r = wide(70, 0.17);
      add(dome(r, 0.5, 0.02, 14), paint(look.color));
      root.add(pile(new CapsuleGeometry(0.3, 1.5, 2, 6), paint("#ffffff"), look.color, 700, r * 0.985, 0.0095, seed, { dome: true, height: 0.5, shift: 0.05 }));
      break;
    }
    case "mound": add(dome(wide(70, 0.165), 0.48, 0.045, 40), paint(look.color, 0.8)); break;
    case "bread": {
      const material = paint("#ffffff", 0.8);
      material.vertexColors = true;
      for (let i = 0; i < amount(32, 1, 5); i++) add(bread(look.color, look.accent ?? look.color, seed + i), material, Math.sin(i * 2.2) * 0.012, 0.011 + i * 0.0145, Math.cos(i * 1.7) * 0.012);
      break;
    }
    case "chunks": root.add(pile(rough(new IcosahedronGeometry(1, 2), 0.13, seed, 2.4), paint("#ffffff"), look.color, amount(5.5, 7, 34), wide(80, 0.125), 0.031, seed, { height: 0.42 })); break;
    case "cubes": root.add(pile(rough(new BoxGeometry(1.5, 1.2, 1.5, 3, 3, 3), 0.03, seed, 3), paint("#ffffff"), look.color, amount(9, 5, 22), wide(80, 0.12), 0.032, seed, { height: 0.35, shift: 0.05 })); break;
    case "leaves": root.add(pile(rough(new SphereGeometry(1, 10, 6).scale(1.25, 0.16, 0.8), 0.22, seed, 4), paint("#ffffff"), look.color, amount(1.6, 18, 90), wide(80, 0.135), 0.04, seed, { height: 0.42, shift: 0.14 })); break;
    case "nuts": root.add(pile(new SphereGeometry(1, 10, 8).scale(1.15, 0.72, 0.78), paint("#ffffff"), look.color, amount(1.3, 9, 90), wide(35, 0.085), 0.0185, seed, { height: 0.32, shift: 0.1 })); break;
    case "egg":
    case "white": {
      const halves = amount(look.form === "egg" ? 50 : 33, 1, 5) * 2, white = paint(look.color, 0.42), yolk = paint(look.accent ?? look.color, 0.6);
      const body = new SphereGeometry(0.078, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.72, 0.76).translate(0, 0.056, 0), face = new CylinderGeometry(0.078, 0.078, 0.002, 32).scale(1, 1, 0.76), centre = new SphereGeometry(0.036, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.28, 0.95);
      for (let i = 0; i < halves; i++) {
        const a = (i / halves) * Math.PI * 2, r = halves > 2 ? 0.09 + halves * 0.008 : 0.075, x = Math.cos(a) * r, z = Math.sin(a) * r;
        add(body, white, x, 0, z);
        add(face, white, x, 0.056, z);
        if (look.form === "egg") add(centre, yolk, x + 0.008, 0.057, z);
      }
      break;
    }
    case "round": {
      const n = amount(120, 1, 3), shape = rough(new SphereGeometry(0.096, 36, 24).scale(1, 0.94, 1), 0.012, seed, 20), skin = paint(look.color, 0.55);
      for (let i = 0; i < n; i++) add(shape, skin, n > 1 ? Math.cos(i * 2.1) * 0.11 : 0, 0.09, n > 1 ? Math.sin(i * 2.1) * 0.11 : 0);
      break;
    }
    case "banana": {
      const skin = paint(look.color, 0.55), tip = paint("#6d5426"), curve = new TorusGeometry(0.17, 0.034, 12, 40, 1.75).rotateX(-Math.PI / 2).translate(-0.1, 0.034, 0.1), end = new SphereGeometry(0.022, 10, 8);
      const from: [number, number] = [0.07, 0.1], to: [number, number] = [-0.1 + 0.17 * Math.cos(1.75), 0.1 - 0.17 * Math.sin(1.75)];
      for (let i = 0; i < amount(100, 1, 3); i++) {
        add(curve, skin, i * 0.05, i * 0.012, i * -0.05);
        for (const [x, z] of [from, to]) add(end, tip, x + i * 0.05, 0.034 + i * 0.012, z - i * 0.05);
      }
      break;
    }
    case "glass": add(glassShape(), steel); add(new CylinderGeometry(0.086, 0.08, 0.004, 36), paint(look.color, 0.35), 0, Math.min(0.215, 0.08 + grams / 1500), 0); break;
    case "dish": add(dishShape(), steel); add(dome(0.064, Math.min(0.5, 0.1 + grams / 90), 0.02, 50), paint(look.color, 0.45), 0, 0.02, 0); break;
  }
}

const RADIUS: Record<Form, number> = { bowl: 0.158, beans: 0.158, mound: 0.17, grains: 0.18, bread: 0.24, chunks: 0.14, cubes: 0.14, leaves: 0.15, egg: 0.19, white: 0.19, round: 0.12, banana: 0.16, nuts: 0.1, glass: 0.1, dish: 0.09 };
interface Place { x: number; z: number; r: number; lift: number }

/** Bowls round the back, bread and rice in front, small dishes and glasses in front of the plate; then a few rounds of pushing apart. */
export function arrange(ids: string[]): Place[] {
  const forms = ids.map((id) => lookOf(id).form), count = (...of: Form[]) => forms.filter((f) => of.includes(f)).length, bowls = count("bowl", "beans"), sides = count("dish", "glass");
  let bowl = 0, big = 0, small = 0, side = 0;
  const places = forms.map((form): Place => {
    const r = RADIUS[form];
    if (form === "dish" || form === "glass") { const x = (side++ - (sides - 1) / 2) * Math.min(0.23, 1.3 / Math.max(1, sides - 1)); return { x, z: 0.74 - Math.abs(x) * 0.35, r, lift: 0 }; }
    if (form === "bowl" || form === "beans") { const a = Math.PI * (1.5 + (bowl++ - (bowls - 1) / 2) * 0.27); return { x: Math.cos(a) * 0.38, z: Math.sin(a) * 0.38, r, lift: 0.014 }; }
    if (form === "bread" || form === "grains" || form === "mound") { const i = big++; return { x: [-0.2, 0.22, 0, 0.3][i % 4], z: [0.16, 0.2, 0.05, -0.05][i % 4], r, lift: 0.014 }; }
    const a = 0.5 + small++ * 0.95;
    return { x: Math.cos(a) * 0.36, z: Math.sin(a) * 0.36, r, lift: 0.014 };
  });
  const on = places.filter((p) => p.lift > 0), crowd = Math.min(1, 0.46 / Math.sqrt(on.reduce((n, p) => n + p.r * p.r, 0) || 1));
  for (const p of on) p.r *= crowd;
  for (let pass = 0; pass < 120; pass++) {
    for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
      const a = on[i], b = on[j], dx = b.x - a.x || 0.01, dz = b.z - a.z || 0.01, d = Math.hypot(dx, dz), gap = a.r + b.r - d;
      if (gap > 0) { const k = (gap / d) * 0.5; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
    for (const p of on) { const d = Math.hypot(p.x, p.z), most = Math.max(0, 0.56 - p.r); if (d > most) { p.x *= most / d; p.z *= most / d; } }
  }
  return places;
}

export interface Serving { id: string; grams: number }

export function Thali({ items, chosen, onPick }: { items: Serving[]; chosen: number | null; onPick: (index: number | null) => void }) {
  const invalidate = useThree((s) => s.invalidate);
  const kit = useMemo(() => {
    const steel = objectMaterial("#c3c4bb", "steel");
    steel.roughness = 0.36;
    steel.metalness = 0.35;
    return { steel, plate: plateShape(), ring: new TorusGeometry(1, 0.03, 8, 64).rotateX(Math.PI / 2), mark: objectMaterial("#2c6a4b") };
  }, []);
  const places = useMemo(() => arrange(items.map((i) => i.id)), [items]);
  useEffect(() => () => { kit.steel.dispose(); kit.plate.dispose(); kit.ring.dispose(); kit.mark.dispose(); }, [kit]);
  useEffect(() => invalidate(), [items, chosen, invalidate]);
  return (
    <group onPointerMissed={() => onPick(null)}>
      <mesh geometry={kit.plate} material={kit.steel} castShadow receiveShadow />
      {items.map((item, i) => {
        const p = places[i], k = p.r / RADIUS[lookOf(item.id).form];
        return (
          <group key={`${item.id}-${i}`} position={[p.x, p.lift, p.z]} onClick={(e) => { e.stopPropagation(); onPick(i); }}>
            <group scale={k}><Ingredient id={item.id} grams={item.grams} steel={kit.steel} /></group>
            {i === chosen && <mesh geometry={kit.ring} material={kit.mark} scale={[p.r, 0.12, p.r]} position-y={0.006} />}
          </group>
        );
      })}
    </group>
  );
}

function Ingredient({ id, grams, steel }: { id: string; grams: number; steel: MeshStandardMaterial }) {
  const root = useRef<Group>(null), grow = useRef(1), invalidate = useThree((s) => s.invalidate), size = Math.max(1, Math.round(grams / 5) * 5);
  useEffect(() => {
    const group = root.current;
    if (!group) return;
    dress(group, lookOf(id), size, seedOf(id), steel);
    grow.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 0;
    invalidate();
    return () => {
      for (const child of [...group.children] as InstancedMesh[]) {
        group.remove(child);
        child.geometry.dispose();
        if (child.material !== steel) (child.material as MeshStandardMaterial).dispose();
        child.dispose();
      }
    };
  }, [id, size, steel, invalidate]);
  // A short settle when something is added or its weight changes; then drawing stops again.
  useFrame((_, dt) => {
    if (!root.current || (grow.current >= 1 && root.current.scale.x === 1)) return;
    grow.current = Math.min(1, grow.current + Math.min(dt, 0.05) * 4);
    root.current.scale.setScalar(grow.current >= 1 ? 1 : 0.86 + 0.14 * (1 - (1 - grow.current) ** 3));
    if (grow.current < 1) invalidate();
  });
  return <group ref={root} />;
}
