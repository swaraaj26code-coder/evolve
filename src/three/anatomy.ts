import { BufferAttribute, Color, type BufferGeometry, type Mesh } from "three";
import table from "@/data/anatomy-parts.json";
import type { MuscleId } from "@/models/training";
import type { PartState } from "./materials";
import { RIG_SCALE } from "./rig";

export interface AnatomyPart {
  name: string;
  group: MuscleId;
  side: "L" | "R";
  depth: "surface" | "deep";
  /** Built from textbook attachments, because the source dataset leaves it out. */
  modelled: boolean;
  at: number[];
  n: number[];
}

export const ANATOMY_PARTS = table as AnatomyPart[];
export type Layer = "surface" | "deep" | "skeleton";

export interface AnatomyGeometry { muscle: BufferGeometry; bone: BufferGeometry; skin: BufferGeometry }

let pending: Promise<AnatomyGeometry> | null = null;

/** One download for the whole app. A failed download is forgotten, so "Try again" can work. */
export function loadAnatomy(): Promise<AnatomyGeometry> {
  pending ??= (async () => {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import("three/addons/loaders/GLTFLoader.js"), import("three/addons/libs/meshopt_decoder.module.js")]);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/models/anatomy.glb?v=${process.env.MODEL_VERSION}`);
    const get = (name: string) => {
      const geometry = (gltf.scene.getObjectByName(name) as Mesh).geometry;
      const packed = geometry.getAttribute("position"), position = new Float32Array(packed.count * 3);
      for (let i = 0; i < packed.count; i++) position.set([packed.getX(i) * RIG_SCALE, packed.getY(i) * RIG_SCALE, packed.getZ(i) * RIG_SCALE], i * 3);
      geometry.setAttribute("position", new BufferAttribute(position, 3));
      return geometry;
    };
    return { muscle: get("muscle"), bone: get("bone"), skin: get("skin") };
  })().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}

const c = (hex: string) => new Color(hex);
export const TONE = {
  belly: c("#a9513d"), deep: c("#95452f"), quiet: c("#c4988a"), chosen: c("#2c6a4b"),
  primary: c("#a83f22"), secondary: c("#d08a5e"), stabiliser: c("#8fa28b"), idle: c("#d6cbb9"),
};

const shown = (part: AnatomyPart, layer: Layer) => (layer === "surface" ? 1 : layer === "deep" && part.depth === "deep" ? 1 : 0);

/** Natural colours, with one muscle group picked out. A picked group shows in every layer. */
export function exploreStates(layer: Layer, chosen: MuscleId | null): PartState[] {
  return ANATOMY_PARTS.map((part) => {
    const on = part.group === chosen;
    return { color: on ? TONE.chosen : chosen ? TONE.quiet : part.depth === "deep" ? TONE.deep : TONE.belly, show: on ? 1 : shown(part, layer), fill: on ? 0.75 : 0 };
  });
}

/** Colours taken from records, for the coverage map. */
export function mapStates(layer: Layer, colors: Record<MuscleId, string>, chosen: MuscleId | null): PartState[] {
  const cache = new Map<string, Color>();
  const tone = (hex: string) => cache.get(hex) ?? cache.set(hex, c(hex)).get(hex)!;
  return ANATOMY_PARTS.map((part) => ({ color: tone(colors[part.group]), show: part.group === chosen ? 1 : shown(part, layer), fill: 0.85 }));
}

export interface Roles { primary: MuscleId[]; secondary: MuscleId[]; stabilisers: MuscleId[] }

/** An exercise: main muscles, helpers and stabilisers on a plain figure. */
export function roleStates({ primary, secondary, stabilisers }: Roles): PartState[] {
  return ANATOMY_PARTS.map(({ group }) => {
    const color = primary.includes(group) ? TONE.primary : secondary.includes(group) ? TONE.secondary : stabilisers.includes(group) ? TONE.stabiliser : TONE.idle;
    return { color, show: 1, fill: color === TONE.idle ? 0.5 : 0.7 };
  });
}
