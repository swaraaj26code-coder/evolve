"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { EXPOSURE_COLOR, type Coverage } from "@/domain/coverage";
import { BONES, LANDMARKS } from "@/data/landmarks";
import { MUSCLES } from "@/data/muscles";
import type { MuscleId } from "@/models/training";
import { ANATOMY_PARTS, exploreStates, mapStates, type Layer } from "@/three/anatomy";
import { Figure } from "@/three/figure";
import { createRig, restJoint } from "@/three/rig";
import { Stage, useSmallDevice, type View } from "@/three/stage";
import { CalloutLayer, Callouts, type Callout } from "./callouts";

const mirror = ([x, y, z]: number[]): [number, number, number] => [-x, y, z];
const spots = (at: number[], facing: [number, number, number]) => [{ at: at as [number, number, number], facing }, { at: mirror(at), facing: mirror(facing) }];

function groupCallouts(): Callout[] {
  return MUSCLES.flatMap((m) => {
    const { part, turn } = LANDMARKS[m.id], found = ANATOMY_PARTS.find((p) => p.name === part && p.side === "L"), a = (turn * Math.PI) / 180;
    // Deep groups get a label only once they are chosen.
    return found && found.depth === "surface" ? [{ key: m.id, text: m.name, spots: spots(found.at, [Math.sin(a) + 0.3, 0, Math.cos(a)]) }] : [];
  });
}

function partCallouts(id: MuscleId): Callout[] {
  return ANATOMY_PARTS.filter((p) => p.group === id && p.side === "L").map((p) => {
    const a = (LANDMARKS[id].turn * Math.PI) / 180;
    // The panel names the muscle, so the label only needs the part.
    return { key: p.name, text: p.name.replace(/^.+, (.)/, (_, first: string) => first.toUpperCase()), spots: spots(p.at, [Math.sin(a), 0, Math.cos(a)]) };
  });
}

function boneCallouts(): Callout[] {
  return BONES.map((b) => {
    const at = restJoint(b.from).lerp(restJoint(b.to), b.at).toArray().map((v, i) => v + b.by[i]);
    return { key: b.name, text: b.name, spots: spots(at, [0.35, 0, b.front ? 1 : -1]) };
  });
}

export interface BodySceneProps {
  layer: Layer;
  chosen: MuscleId | null;
  view: View;
  /** Colours come from records in this mode. */
  coverage: Record<MuscleId, Coverage> | null;
  labels: boolean;
  onPick: (muscle: MuscleId | null) => void;
  fallback: ReactNode;
  footer?: ReactNode;
}

export default function BodyScene({ layer, chosen, view, coverage, labels, onPick, fallback, footer }: BodySceneProps) {
  const rig = useMemo(() => createRig(), []), small = useSmallDevice(), root = useRef<HTMLDivElement>(null);
  const states = useMemo(() => {
    if (!coverage) return exploreStates(layer, chosen);
    const colors = Object.fromEntries(MUSCLES.map((m) => [m.id, EXPOSURE_COLOR[coverage[m.id].exposure]])) as Record<MuscleId, string>;
    return mapStates(layer, colors, chosen);
  }, [coverage, layer, chosen]);
  const callouts = useMemo(() => (!labels ? [] : chosen ? partCallouts(chosen) : layer === "skeleton" ? boneCallouts() : groupCallouts()), [labels, chosen, layer]);
  return (
    <Stage className="relative h-full" view={view} label="A 3D reference figure. Everything it shows is also in the list of muscles and the details beside it." loading="Loading the 3D figure" fallback={fallback}
      footer={footer}
      overlay={callouts.length > 0 && <CalloutLayer items={callouts} layer={root} onPick={chosen || layer === "skeleton" ? undefined : (key) => onPick(key as MuscleId)} />}>
      <Figure rig={rig} states={states} layer={layer} shadows={!small} onPick={(i) => onPick(i === null ? null : ANATOMY_PARTS[i].group)} />
      <Callouts items={callouts} layer={root} perSide={small ? 6 : 9} />
    </Stage>
  );
}
