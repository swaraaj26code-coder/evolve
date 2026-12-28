"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, Suspense, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { CustomToneMapping, MathUtils, PCFShadowMap, Vector3 } from "three";
import type { OrbitControls as Controls } from "three-stdlib";

export interface View {
  /** Degrees round the subject: 0 is the front, 90 its left side. */
  turn: number;
  tilt: number;
  distance: number;
  /** Point looked at, or just its height. */
  aim: number | [number, number, number];
  /** Metres that must fit across the picture. */
  width?: number;
  /** Change it to fly back to the same view. */
  key?: string | number;
}

const query = (text: string) => ({
  subscribe: (cb: () => void) => { const m = window.matchMedia(text); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
  get: () => window.matchMedia(text).matches,
});
const REDUCED = query("(prefers-reduced-motion: reduce)"), SMALL = query("(max-width: 47.99rem), (pointer: coarse)");
export const useReducedMotion = () => useSyncExternalStore(REDUCED.subscribe, REDUCED.get, () => false);
export const useSmallDevice = () => useSyncExternalStore(SMALL.subscribe, SMALL.get, () => false);

let supported: boolean | null = null;
function hasWebGL(): boolean {
  if (supported === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      supported = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

class Boundary extends Component<{ fallback: (retry: () => void) => ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? this.props.fallback(() => this.setState({ failed: false })) : this.props.children;
  }
}

function CameraRig({ view, reduced, limits }: { view: View; reduced: boolean; limits: [number, number] }) {
  const { camera, gl, invalidate, size } = useThree(), touch = useSmallDevice();
  const controls = useRef<Controls>(null), goal = useRef<{ at: Vector3; aim: Vector3 } | null>(null);
  const { turn, tilt, distance, key, width = 0.95 } = view, [ax, ay, az] = typeof view.aim === "number" ? [0, view.aim, 0] : view.aim;
  // Step back when the canvas is too narrow for the subject (0.573 is the picture height at one metre).
  const fit = Math.max(1, width / (0.573 * (size.width / size.height) * distance));

  useEffect(() => {
    const a = MathUtils.degToRad(turn), t = MathUtils.degToRad(tilt), d = distance * fit;
    const target = new Vector3(ax, ay, az);
    goal.current = { at: new Vector3(Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)).multiplyScalar(d).add(target), aim: target };
    if (reduced || !controls.current || camera.position.lengthSq() < 0.01 || camera.userData.placed !== true) {
      camera.position.copy(goal.current.at);
      controls.current?.target.copy(target);
      controls.current?.update();
      camera.lookAt(target);
      camera.userData.placed = true;
      goal.current = null;
    }
    invalidate();
  }, [turn, tilt, distance, ax, ay, az, key, fit, reduced, camera, invalidate]);

  useFrame((_, dt) => {
    const g = goal.current, c = controls.current;
    if (!g || !c) return;
    // Swing round the subject instead of cutting through it.
    const from = camera.position.clone().sub(c.target), to = g.at.clone().sub(g.aim), k = 1 - Math.exp(-Math.min(dt, 0.05) * 6);
    const a0 = Math.atan2(from.x, from.z), a1 = Math.atan2(to.x, to.z), swing = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
    const r0 = Math.hypot(from.x, from.z), r1 = Math.hypot(to.x, to.z), a = a0 + swing * k, r = MathUtils.lerp(r0, r1, k);
    c.target.lerp(g.aim, k);
    camera.position.set(c.target.x + Math.sin(a) * r, c.target.y + MathUtils.lerp(from.y, to.y, k), c.target.z + Math.cos(a) * r);
    c.update();
    if (Math.abs(swing) < 0.004 && camera.position.distanceTo(g.at) < 0.006) goal.current = null;
    else invalidate();
  });

  // On touch screens a vertical swipe scrolls the page; sideways turns the figure and a pinch zooms.
  useEffect(() => { if (touch) gl.domElement.style.touchAction = "pan-y"; });

  return <OrbitControls ref={controls} makeDefault enablePan={false} minDistance={limits[0]} maxDistance={limits[1] * fit} maxPolarAngle={1.62} dampingFactor={0.12} enableDamping={!reduced} onStart={() => { goal.current = null; }} />;
}

function Lights({ shadows }: { shadows: boolean }) {
  return (
    <>
      <hemisphereLight args={["#fff8ea", "#b3bda9", 1.55]} />
      <directionalLight position={[2.4, 4.2, 3.2]} intensity={2.5} color="#fff1db" castShadow={shadows} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.012} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-1.6, 1.6, 2.4, -1.2, 0.5, 9]} />
      </directionalLight>
      <directionalLight position={[-3.2, 2.2, -2.8]} intensity={1.35} color="#dbeadf" />
      <directionalLight position={[3, 1.2, -3]} intensity={0.7} color="#ffd9bd" />
    </>
  );
}

/** Floor: a soft pool of tone that fades into the page, with the real shadow on top. */
export function Floor({ shadows, radius = 1.15, y = 0 }: { shadows: boolean; radius?: number; y?: number }) {
  return (
    <group rotation-x={-Math.PI / 2} position-y={y}>
      <mesh position-z={-0.002}>
        <circleGeometry args={[radius, 64]} />
        <shaderMaterial transparent depthWrite={false} vertexShader="varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
          fragmentShader="varying vec2 vUv; void main(){ float r = length(vUv); float ring = smoothstep(0.012, 0.0, abs(r - 0.80)) * 0.12; gl_FragColor = vec4(0.42, 0.47, 0.38, max(ring, (1.0 - smoothstep(0.0, 0.95, r)) * 0.30)); }" />
      </mesh>
      {shadows && (
        <mesh receiveShadow>
          <planeGeometry args={[6, 6]} />
          <shadowMaterial transparent opacity={0.2} color="#1b2a21" />
        </mesh>
      )}
    </group>
  );
}

function ContextWatch({ onLost }: { onLost: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => { e.preventDefault(); onLost(); };
    el.addEventListener("webglcontextlost", lost);
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  return null;
}

export interface StageProps {
  view: View;
  /** Read by screen readers in place of the picture. */
  label: string;
  /** The same content without 3D. */
  fallback: ReactNode;
  loading: string;
  children: ReactNode;
  className?: string;
  limits?: [number, number];
  floor?: number | null;
  floorRadius?: number;
  /** Drawn over the picture. */
  overlay?: ReactNode;
  /** Controls under the picture. Not shown with the fallback. */
  footer?: ReactNode;
}

/** The one place a WebGL canvas is created. It draws only when something changes, and always has a way out. */
export function Stage({ view, label, fallback, loading, children, className, limits = [0.9, 5.2], floor = 0, floorRadius, overlay, footer }: StageProps) {
  const reduced = useReducedMotion(), small = useSmallDevice();
  const [lost, setLost] = useState(false), [attempt, setAttempt] = useState(0);

  const plain = (text: string, retry?: () => void) => (
    <div className={className}>
      <div className="flex h-full flex-col overflow-auto">
        <p role="status" className="mb-3 text-sm text-ink-soft">
          {text} {retry && <button type="button" className="link min-h-10 font-medium" onClick={retry}>Try the 3D view again</button>}
        </p>
        {fallback}
      </div>
    </div>
  );
  const again = () => { setLost(false); setAttempt((n) => n + 1); };

  if (!hasWebGL()) return plain("This browser cannot show 3D, so here is the flat version.");
  if (lost) return plain("The 3D view stopped, usually because the device ran low on memory.", again);

  return (
    <Boundary key={attempt} fallback={(retry) => plain("The 3D model could not be loaded.", () => { retry(); again(); })}>
      <div className={className}>
        <div className="flex h-full flex-col">
          <div className="relative min-h-0 grow" role="img" aria-label={label}>
            <Suspense fallback={<Placeholder text={loading} />}>
              <Canvas key={small ? "small" : "large"} frameloop="demand" dpr={[1, small ? 1.6 : 2]} shadows={small ? false : { type: PCFShadowMap }} camera={{ fov: 32, near: 0.05, far: 30, position: [0, 0, 0] }}
                gl={{ antialias: true, alpha: true, toneMapping: CustomToneMapping, toneMappingExposure: 1, powerPreference: "default" }}>
                <ContextWatch onLost={() => setLost(true)} />
                <CameraRig view={view} reduced={reduced} limits={limits} />
                <Lights shadows={!small} />
                {floor !== null && <Floor shadows={!small} y={floor} radius={floorRadius} />}
                {children}
              </Canvas>
            </Suspense>
            {overlay}
          </div>
          {footer}
        </div>
      </div>
    </Boundary>
  );
}

export function Placeholder({ text }: { text: string }) {
  return (
    <div className="grid h-full place-items-center" role="status">
      <div className="text-center">
        <div className="skeleton mx-auto h-40 w-20 rounded-full" aria-hidden="true" />
        <p className="mt-4 text-sm text-ink-soft">{text}</p>
      </div>
    </div>
  );
}
