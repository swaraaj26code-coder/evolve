"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { CalloutLayer, Callouts } from "@/components/body/callouts";
import { FOOD_BY_ID } from "@/data/foods";
import type { BuildItem } from "@/models/log";
import { Stage, useSmallDevice } from "@/three/stage";
import { arrange, Thali } from "@/three/thali";

const VIEW = { turn: 12, tilt: 48, distance: 2.35, aim: [0, 0, 0.1] as [number, number, number], width: 1.75 };

export default function ThaliScene({ items, chosen, onPick, fallback }: { items: BuildItem[]; chosen: number | null; onPick: (i: number | null) => void; fallback: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), small = useSmallDevice();
  const servings = useMemo(() => items.map((i) => ({ id: i.food, grams: i.grams })), [items]);
  const labels = useMemo(() => {
    const places = arrange(servings.map((s) => s.id));
    return servings.map((s, i) => ({
      key: String(i),
      text: `${FOOD_BY_ID[s.id].name.replace(/ \(.*/, "")}, ${s.grams} g`,
      spots: [{ at: [places[i].x, 0.09, places[i].z] as [number, number, number], facing: [0, 1, 0] as [number, number, number] }],
    }));
  }, [servings]);
  // A small plate cannot hold every label, so only the chosen food is named there.
  const shown = useMemo(() => (small ? labels.filter((l) => l.key === String(chosen)) : labels), [small, labels, chosen]);
  return (
    <Stage className="relative h-full" view={VIEW} limits={[1.1, 3.4]} floorRadius={1.25} loading="Setting the plate" fallback={fallback} label="An illustration of the meal on a steel plate. Every ingredient and weight is listed beside it."
      overlay={<CalloutLayer items={shown} layer={root} onPick={(key) => onPick(Number(key))} />}>
      <Thali items={servings} chosen={chosen} onPick={onPick} />
      <Callouts items={shown} layer={root} perSide={8} />
    </Stage>
  );
}
