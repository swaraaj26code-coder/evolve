"use client";

import { Line } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import { roleStates, type Roles } from "./anatomy";
import { Equipment, moveEquipment } from "./equipment";
import { Figure } from "./figure";
import type { Motion } from "./motions";
import { at, duration, tracked, trajectory } from "./playback";
import { solve, type JointAngles } from "./pose";
import { applyPose, createRig } from "./rig";
import { useSmallDevice } from "./stage";

/** Shared between the scene and its controls, so moving the slider does not re-render the page. */
export interface Playback {
  time: number;
  playing: boolean;
  speed: number;
  /** Told about every drawn frame. */
  onFrame?: (time: number, phase: number, angles: JointAngles) => void;
  /** Ask the scene for one more frame. */
  redraw?: () => void;
}

export function Performer({ motion, roles, playback, path }: { motion: Motion; roles: Roles; playback: Playback; path: boolean }) {
  const rig = useMemo(() => createRig(), []);
  const states = useMemo(() => roleStates(roles), [roles]);
  const line = useMemo(() => trajectory(motion), [motion]);
  const gear = useRef<Group>(null), dot = useRef<Mesh>(null), clock = useRef(playback);
  const small = useSmallDevice(), invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    clock.current = playback;
    playback.redraw = () => invalidate();
    invalidate();
    return () => { playback.redraw = undefined; };
  }, [playback, invalidate, motion]);

  useFrame((_, dt) => {
    const p = clock.current;
    if (p.playing) p.time = (p.time + Math.min(dt, 0.05) * p.speed) % duration(motion);
    const { pose, phase } = at(motion, p.time), solved = solve(pose);
    applyPose(rig, solved);
    if (gear.current) moveEquipment(gear.current, rig);
    dot.current?.position.set(...tracked(solved, motion.track));
    p.onFrame?.(p.time, phase, solved.angles.L);
    if (p.playing) invalidate();
  });

  return (
    <>
      <Figure rig={rig} states={states} shadows={!small} />
      <Equipment motion={motion} group={gear} />
      {path && (
        <>
          <Line points={line} color="#a34a28" lineWidth={2} transparent opacity={0.75} depthTest={false} renderOrder={5} />
          <mesh ref={dot} renderOrder={6}><sphereGeometry args={[0.014, 16, 12]} /><meshBasicMaterial color="#a34a28" depthTest={false} transparent /></mesh>
        </>
      )}
    </>
  );
}
