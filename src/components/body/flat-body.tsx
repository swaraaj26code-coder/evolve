"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { MUSCLES, MUSCLE_BY_ID } from "@/data/muscles";
import type { MuscleId } from "@/models/training";

/** The figure as two drawings, for browsers without 3D. */
export function FlatBody({ front, back, chosen, colors, onPick }: { front: ReactNode; back: ReactNode; chosen: MuscleId | null; colors: Record<MuscleId, string> | null; onPick: (m: MuscleId) => void }) {
  const map = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const el of map.current?.querySelectorAll<SVGGElement>("[data-region]") ?? []) {
      const muscle = MUSCLES.find((m) => m.region === el.dataset.region);
      el.toggleAttribute("data-on", !!chosen && el.dataset.region === MUSCLE_BY_ID[chosen].region);
      el.style.fill = colors && muscle ? colors[muscle.id] : "";
    }
  }, [chosen, colors]);
  return (
    <div ref={map} className="mx-auto grid max-w-md grid-cols-2 gap-4" onClick={(e) => {
      const region = (e.target as Element).closest<SVGGElement>("[data-region]")?.dataset.region, hit = MUSCLES.find((m) => m.region === region);
      if (hit) onPick(hit.id);
    }}>
      <figure>{front}<figcaption className="mt-1 text-center text-sm text-ink-soft">Front</figcaption></figure>
      <figure>{back}<figcaption className="mt-1 text-center text-sm text-ink-soft">Back</figcaption></figure>
    </div>
  );
}
