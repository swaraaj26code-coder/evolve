"use client";

import { RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, type RefObject } from "react";
import { Matrix4, Quaternion, Vector3, type Group, type Mesh, type MeshStandardMaterial } from "three";
import { objectMaterial, type Finish } from "./materials";
import type { Motion, Prop } from "./motions";
import { restJoint, SIDES, type Rig, type Side } from "./rig";

/** Equipment is built from primitives, sized in metres. */
const COLORS: Record<string, [string, Finish]> = {
  iron: ["#3a443d", "matte"], steel: ["#a9ada5", "steel"], pad: ["#2d5a45", "cloth"], frame: ["#c9c1ad", "matte"], wood: ["#c3a57d", "wood"], mat: ["#b9cbb8", "cloth"], cable: ["#4a5a50", "matte"], bag: ["#a85a3a", "cloth"],
};
export type Kit = Record<keyof typeof COLORS, MeshStandardMaterial>;

export function useKit(): Kit {
  const kit = useMemo(() => Object.fromEntries(Object.entries(COLORS).map(([k, [color, finish]]) => [k, objectMaterial(color, finish)])) as Kit, []);
  useEffect(() => () => { for (const m of Object.values(kit)) m.dispose(); }, [kit]);
  return kit;
}

function Dumbbell({ kit, size = 1 }: { kit: Kit; size?: number }) {
  return (
    <group scale={size}>
      <mesh material={kit.steel} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.0145, 0.0145, 0.15, 14]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position-x={s * 0.105}>
          <mesh material={kit.iron} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.052, 0.052, 0.066, 6]} /></mesh>
          <mesh material={kit.iron} position-x={s * 0.036} rotation-z={Math.PI / 2}><cylinderGeometry args={[s > 0 ? 0.040 : 0.052, s > 0 ? 0.052 : 0.040, 0.012, 6]} /></mesh>
        </group>
      ))}
    </group>
  );
}

function Barbell({ kit, pad }: { kit: Kit; pad?: boolean }) {
  return (
    <group>
      <mesh material={kit.steel} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.014, 0.014, 1.86, 16]} /></mesh>
      {pad && <mesh material={kit.pad} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.042, 0.042, 0.42, 20]} /></mesh>}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={kit.steel} position-x={s * 0.8} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.024, 0.024, 0.26, 16]} /></mesh>
          <mesh material={kit.iron} position-x={s * 0.72} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.185, 0.185, 0.038, 40]} /></mesh>
          <mesh material={kit.pad} position-x={s * 0.756} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.135, 0.135, 0.028, 40]} /></mesh>
        </group>
      ))}
    </group>
  );
}

const Rod = ({ kit, r = 0.008, tone = "cable" }: { kit: Kit; r?: number; tone?: keyof Kit }) => <mesh material={kit[tone]} castShadow><cylinderGeometry args={[r, r, 1, 10]} /></mesh>;

/** Things that stay where they are. */
function Fixture({ prop, kit }: { prop: Prop; kit: Kit }) {
  switch (prop.kind) {
    case "bench": {
      const { at: [x, y, z], tilt = 0, length = 1.1, width = 0.3 } = prop, a = (tilt * Math.PI) / 180, foot = Math.max(0, length / 2 - 0.12);
      return (
        <group>
          <group position={[x, y - 0.035, z]} rotation-x={a}><RoundedBox args={[width, 0.07, length]} radius={0.025} smoothness={3} material={kit.pad} castShadow receiveShadow /></group>
          {[-foot, foot].map((f) => {
            const top = y - 0.07 - Math.sin(a) * f, depth = z + Math.cos(a) * f;
            return top > 0.05 && Math.abs(tilt) < 70 && (
              <group key={f}>
                <mesh material={kit.frame} position={[x, top / 2, depth]} castShadow><boxGeometry args={[0.05, top, 0.05]} /></mesh>
                <mesh material={kit.frame} position={[x, 0.02, depth]}><boxGeometry args={[Math.min(0.42, width + 0.1), 0.04, 0.05]} /></mesh>
              </group>
            );
          })}
        </group>
      );
    }
    case "box":
      return <RoundedBox args={[...prop.size]} radius={0.012} smoothness={2} position={[...prop.at]} material={kit.wood} castShadow receiveShadow />;
    case "mat": {
      const [x, y, z] = prop.at ?? [0, 0, 0];
      return <RoundedBox args={[0.68, 0.014, prop.length ?? 1.8]} radius={0.006} smoothness={2} position={[x, y + 0.005, z]} material={kit.mat} receiveShadow />;
    }
    case "bar":
      return (
        <group>
          <mesh material={kit.steel} position={[0, prop.y, prop.z]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.015, 0.015, prop.width, 16]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} material={kit.frame} position={[(s * prop.width) / 2, (prop.y + 0.03) / 2, prop.z]} castShadow><boxGeometry args={[0.05, prop.y + 0.03, 0.07]} /></mesh>)}
        </group>
      );
    case "cable": {
      const [x, y, z] = prop.from, back = Math.max(z + 0.06, 0.8), h = Math.max(y + 0.12, 1.5);
      return (
        <group>
          <mesh material={kit.frame} position={[x, h / 2, back]} castShadow><boxGeometry args={[0.09, h, 0.09]} /></mesh>
          <mesh material={kit.frame} position={[x, 0.02, back]}><boxGeometry args={[0.6, 0.04, 0.12]} /></mesh>
          {back - z > 0.1 && <mesh material={kit.frame} position={[x, y + 0.075, (back + z) / 2]} castShadow><boxGeometry args={[0.06, 0.06, back - z]} /></mesh>}
          <mesh material={kit.iron} position={[x, y, z]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.045, 0.045, 0.028, 24]} /></mesh>
          <mesh material={kit.iron} position={[x, 0.42, back + 0.09]} castShadow><boxGeometry args={[0.26, 0.52, 0.1]} /></mesh>
        </group>
      );
    }
    default:
      return null;
  }
}

/** Things that move with the figure. Each group carries a name that `moveEquipment` looks up. */
function Carried({ prop, kit }: { prop: Prop; kit: Kit }) {
  switch (prop.kind) {
    case "dumbbell":
      return prop.at === "hands" ? <>{SIDES.map((s) => <group key={s} name={`grip${s}`}><Dumbbell kit={kit} /></group>)}</> : <group name={prop.at === "between" ? "between" : prop.at === "handL" ? "gripL" : "gripR"}><Dumbbell kit={kit} size={prop.at === "between" ? 1.15 : 1} /></group>;
    case "barbell":
      return <group name={prop.at === "hands" ? "barHands" : prop.at === "back" ? "barBack" : "barHips"}><Barbell kit={kit} pad={prop.at !== "hands"} /></group>;
    case "backpack":
      return <group name="pack"><RoundedBox args={[0.3, 0.42, 0.17]} radius={0.055} smoothness={4} material={kit.bag} castShadow /><RoundedBox args={[0.22, 0.17, 0.05]} radius={0.022} smoothness={3} position={[0, -0.08, -0.095]} material={kit.bag} castShadow /></group>;
    case "cable":
      return (
        <>
          <group name="cable" userData={{ from: prop.from }}><Rod kit={kit} r={0.005} /></group>
          {prop.handle === "rope" ? SIDES.map((s) => <group key={s} name={`rope${s}`}><Rod kit={kit} r={0.013} tone="bag" /></group>)
            : <group name="handle"><mesh material={kit.steel} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.014, 0.014, prop.handle === "bar" ? 1.0 : 0.2, 14]} /></mesh></group>}
        </>
      );
    case "band":
      return <>{SIDES.map((s) => <group key={s} name={`band${s}`} userData={{ from: prop.from }}><Rod kit={kit} r={0.007} tone="bag" /></group>)}</>;
    case "plate":
      return <group name="plate"><RoundedBox args={[0.56, 0.035, 0.5]} radius={0.01} smoothness={2} material={kit.frame} castShadow /><mesh material={kit.iron} position-y={-0.09} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.17, 0.17, 0.62, 36]} /></mesh></group>;
    case "roller":
      return <group name="roller"><mesh material={kit.pad} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.05, 0.05, 0.44, 24]} /></mesh><group name="rollerArm"><Rod kit={kit} r={0.018} tone="frame" /></group></group>;
    case "sliders":
      return <>{SIDES.map((s) => <group key={s} name={`slider${s}`}><RoundedBox args={[0.13, 0.014, 0.17]} radius={0.006} smoothness={2} material={kit.bag} /></group>)}</>;
    default:
      return null;
  }
}

export function Equipment({ motion, group }: { motion: Motion; group: RefObject<Group | null> }) {
  const kit = useKit();
  return (
    <group>
      {motion.props.map((p, i) => <Fixture key={i} prop={p} kit={kit} />)}
      <group ref={group}>{motion.props.map((p, i) => <Carried key={i} prop={p} kit={kit} />)}</group>
    </group>
  );
}

/* ---------- placing the carried things, once for each frame ---------- */

const fore = restJoint("handL").sub(restJoint("forearmL")).normalize();
const palmAxis: Record<Side, Vector3> = {
  L: fore.clone().cross(new Vector3(0, 0, 1)).normalize(),
  R: new Vector3(-fore.x, fore.y, fore.z).cross(new Vector3(0, 0, 1)).normalize(),
};
/** From the wrist to the middle of a closed grip. */
const gripAt = Object.fromEntries(SIDES.map((s) => [s, restJoint(`fingers${s}`).sub(restJoint(`hand${s}`)).multiplyScalar(0.98).add(new Vector3(0, 0, 0.030))])) as Record<Side, Vector3>;
const gripTurn = Object.fromEntries(SIDES.map((s) => [s, new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), palmAxis[s])])) as Record<Side, Quaternion>;

const UP = new Vector3(0, 1, 0), RIGHT = new Vector3(1, 0, 0);

function stretch(target: Group | Mesh, from: Vector3, to: Vector3) {
  const d = to.clone().sub(from), length = d.length() || 1e-4;
  target.position.copy(from).addScaledVector(d, 0.5);
  target.quaternion.setFromUnitVectors(UP, d.divideScalar(length));
  target.scale.set(1, length, 1);
}

export function moveEquipment(root: Group, { bones }: Rig) {
  const get = (name: string) => root.getObjectByName(name) as Group | undefined;
  const place = (bone: string, offset: Vector3) => offset.applyMatrix4(bones[bone].matrixWorld);
  const spin = (bone: string) => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(bones[bone].matrixWorld));
  const grip = { L: place("handL", gripAt.L.clone()), R: place("handR", gripAt.R.clone()) }, centre = grip.L.clone().add(grip.R).multiplyScalar(0.5);
  const across = grip.L.clone().sub(grip.R).normalize();

  for (const s of SIDES) {
    const held = get(`grip${s}`);
    if (held) { held.position.copy(grip[s]); held.quaternion.copy(spin(`hand${s}`)).multiply(gripTurn[s]); }
    const slider = get(`slider${s}`);
    if (slider) slider.position.copy(place(`foot${s}`, new Vector3(0, -0.06, -0.03))).setY(0.007);
    const band = get(`band${s}`);
    if (band) stretch(band, new Vector3(...(band.userData.from as [number, number, number])).setX(s === "L" ? 0.03 : -0.03), place("footL", new Vector3(s === "L" ? 0.04 : -0.04, -0.07, 0.09)));
  }
  const between = get("between");
  if (between) { between.quaternion.copy(spin("thorax")).multiply(new Quaternion().setFromUnitVectors(RIGHT, UP)); between.position.copy(centre).addScaledVector(UP.clone().applyQuaternion(spin("thorax")), -0.045); }
  const hands = get("barHands");
  if (hands) { hands.position.copy(centre); hands.quaternion.setFromUnitVectors(RIGHT, across); }
  const back = get("barBack");
  if (back) { back.position.copy(centre); back.quaternion.setFromUnitVectors(RIGHT, across); }
  const hips = get("barHips");
  if (hips) { hips.position.copy(place("pelvis", new Vector3(0, 0.045, 0.128))); }
  const pack = get("pack");
  if (pack) { pack.position.copy(place("thorax", new Vector3(0, 0.09, -0.19))); pack.quaternion.copy(spin("thorax")); }
  const cable = get("cable");
  if (cable) stretch(cable, new Vector3(...(cable.userData.from as [number, number, number])), get("ropeL") ? centre.clone().lerp(new Vector3(...(cable.userData.from as [number, number, number])), 0.16) : centre);
  const handle = get("handle");
  if (handle) { handle.position.copy(centre); handle.quaternion.setFromUnitVectors(RIGHT, across); }
  for (const s of SIDES) { const rope = get(`rope${s}`); if (rope && cable) stretch(rope, centre.clone().lerp(new Vector3(...(cable.userData.from as [number, number, number])), 0.16), grip[s]); }
  const plate = get("plate");
  if (plate) { const q = spin("footL"), l = place("footL", new Vector3(0, -0.09, 0.06)), r = place("footR", new Vector3(0, -0.09, 0.06)); plate.position.copy(l.add(r).multiplyScalar(0.5)); plate.quaternion.copy(q); }
  const roller = get("roller");
  if (roller) {
    const l = place("shinL", restJoint("footL").sub(restJoint("shinL")).multiplyScalar(0.9).add(new Vector3(0, 0, -0.088))), r = place("shinR", restJoint("footR").sub(restJoint("shinR")).multiplyScalar(0.9).add(new Vector3(0, 0, -0.088)));
    roller.position.copy(l.add(r).multiplyScalar(0.5));
    const arm = get("rollerArm"), knee = place("shinL", new Vector3(0.2, 0, 0)).sub(roller.position);
    if (arm) stretch(arm, new Vector3(0.22, 0, 0), knee);
  }
}
