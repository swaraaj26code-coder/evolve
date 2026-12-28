"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import type { Exercise } from "@/models/training";
import { MOTIONS } from "@/three/motions";
import { Performer, type Playback } from "@/three/performer";
import { frame } from "@/three/playback";
import { Stage } from "@/three/stage";

export default function StudioScene({ exercise, playback, path, turn, fallback, onReady }: { exercise: Exercise; playback: Playback; path: boolean; turn: number | null; fallback: ReactNode; onReady?: () => void }) {
  const motion = MOTIONS[exercise.slug], view = useMemo(() => frame(motion), [motion]);
  useEffect(() => onReady?.(), [onReady]);
  return (
    <Stage className="relative h-full" loading="Loading the movement" fallback={fallback} view={turn === null ? view : { ...view, turn }} floorRadius={1.3}
      label={`A 3D figure performing the ${exercise.name.toLowerCase()}. The phases and technique are written out beside it.`}>
      <Performer motion={motion} roles={exercise} playback={playback} path={path} />
    </Stage>
  );
}
