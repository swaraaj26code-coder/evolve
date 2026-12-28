"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cite } from "@/components/evidence/cite";
import { cx } from "@/components/ui/cx";
import { Segmented } from "@/components/ui/segmented";
import { MUSCLE_BY_ID } from "@/data/muscles";
import { angleOf, JOINT_LABEL, jointRanges, lengthOf, phasesOf, type JointKey } from "@/domain/movement";
import type { Exercise, MuscleId } from "@/models/training";
import type { Playback } from "@/three/performer";

const StudioScene = dynamic(() => import("./studio-scene"), { ssr: false, loading: () => <p role="status" className="grid h-full place-items-center text-sm text-ink-soft">Loading the movement</p> });

const VIEWS: Record<string, number | null> = { best: null, front: 0, side: 90, back: 180 };
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The 3D demonstration with its controls. Time lives in a plain object, so playing does not re-render the page. */
export function Studio({ exercise, steps, compact = false }: { exercise: Exercise; steps: string[]; compact?: boolean }) {
  const { slug } = exercise, phases = useMemo(() => phasesOf(slug), [slug]), ranges = useMemo(() => jointRanges(slug), [slug]), total = lengthOf(slug);
  const [playing, setPlaying] = useState(false), [speed, setSpeed] = useState("1"), [path, setPath] = useState(true), [view, setView] = useState("best"), [phase, setPhase] = useState(0);
  const slider = useRef<HTMLInputElement>(null), root = useRef<HTMLDivElement>(null), readout = useRef<Partial<Record<JointKey, HTMLElement | null>>>({}), wanted = useRef(false);

  const playback = useMemo<Playback>(() => ({ time: 0, playing: false, speed: 1 }), [slug]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let last = -1, shown = 0;
    playback.onFrame = (time, index, angles) => {
      if (slider.current) slider.current.value = String(time);
      if (index !== last) { last = index; setPhase(index); }
      const now = performance.now();
      if (now - shown < 90 && playback.playing) return;
      shown = now;
      for (const { key } of ranges) { const el = readout.current[key]; if (el) el.textContent = `${Math.round(angleOf(angles, key))}°`; }
    };
    return () => { playback.onFrame = undefined; };
  }, [playback, ranges]);

  const run = useCallback((on: boolean) => { playback.playing = on; setPlaying(on); playback.redraw?.(); }, [playback]);
  const ready = useCallback(() => { if (!calm()) { wanted.current = true; run(true); } }, [run]);

  // Nothing is drawn while the figure is scrolled out of sight.
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && playback.playing) run(false); else if (entry.isIntersecting && wanted.current && !playback.playing) run(true); }, { threshold: 0.15 });
    if (root.current) watch.observe(root.current);
    return () => watch.disconnect();
  }, [playback, run]);

  const toggle = () => { wanted.current = !playing; run(!playing); };
  const seek = (time: number) => { wanted.current = false; run(false); playback.time = Math.min(time, total - 0.001); playback.redraw?.(); };

  const written = <ol className="list-decimal space-y-2 pl-5">{steps.map((s) => <li key={s}>{s}</li>)}</ol>;
  return (
    <div ref={root}>
      <div className={cx("-mx-5 sm:mx-0", compact ? "h-72" : "h-[min(26rem,60svh)] lg:h-[min(34rem,62dvh)]")}>
        <StudioScene exercise={exercise} playback={playback} path={path} turn={VIEWS[view]} fallback={written} onReady={ready} />
      </div>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause the movement" : "Play the movement"} className="grid size-11 shrink-0 place-items-center rounded-full bg-forest text-ivory hover:bg-forest-deep">
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">{playing ? <path d="M3 2h3.500v12H3zM9.500 2H13v12H9.500z" /> : <path d="M4 2l9.500 6L4 14z" />}</svg>
        </button>
        <input ref={slider} type="range" min={0} max={total} step={0.01} defaultValue={0} aria-label="Position in the repetition" aria-valuetext={phases[phase]?.name} onChange={(e) => seek(Number(e.target.value))} className="h-11 min-w-0 grow accent-forest" />
        <Segmented label="Speed" value={speed} onValue={(v) => { setSpeed(v); playback.speed = Number(v); }} options={[{ value: "0.5", label: "½×" }, { value: "1", label: "1×" }]} />
      </div>
      <ol className="mt-2 flex flex-wrap gap-1.5" aria-label="Phases of one repetition">
        {phases.map((p, i) => (
          <li key={i}><button type="button" aria-current={i === phase ? "step" : undefined} onClick={() => seek(p.start + 0.001)} className={cx("min-h-10 rounded-sm px-3 text-sm", i === phase ? "bg-mint font-semibold text-forest" : "bg-shade text-ink-soft hover:text-ink")}>{p.name} <span className="nums font-normal">{p.seconds.toFixed(1)} s</span></button></li>
        ))}
      </ol>
      {!compact && (
        <>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Segmented label="Camera" value={view} onValue={setView} options={[{ value: "best", label: "Best angle" }, { value: "front", label: "Front" }, { value: "side", label: "Side" }, { value: "back", label: "Back" }]} />
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-forest" checked={path} onChange={(e) => { setPath(e.target.checked); playback.redraw?.(); }} />Show the path</label>
          </div>
          <div className="mt-6 grid gap-x-12 gap-y-6 border-t border-line pt-5 sm:grid-cols-2">
            <div>
              <h2 className="type-subheading">Muscles at work</h2>
              <dl className="mt-2 space-y-2">
                <Role color="#a83f22" name="Main" ids={exercise.primary} /><Role color="#d08a5e" name="Helping" ids={exercise.secondary} /><Role color="#8fa28b" name="Steadying" ids={exercise.stabilisers} />
              </dl>
            </div>
            <div>
              <h2 className="type-subheading">Joints in this demonstration</h2>
              <table className="mt-2 w-full max-w-xs text-sm">
                <thead className="text-left text-ink-soft"><tr><th className="font-normal">Joint</th><th className="text-right font-normal">Now</th><th className="text-right font-normal">Range</th></tr></thead>
                <tbody>{ranges.map((r) => <tr key={r.key} className="border-t border-line"><th scope="row" className="py-1.5 text-left font-medium">{JOINT_LABEL[r.key]}</th><td className="nums text-right" ref={(el) => { readout.current[r.key] = el; }}>{r.from}°</td><td className="nums text-right text-ink-soft">{r.from}° to {r.to}°</td></tr>)}</tbody>
              </table>
              {ranges.length === 0 && <p className="mt-2 text-sm text-ink-soft">The large joints hold still here. The work is in not moving.</p>}
            </div>
          </div>
          <p className="mt-4 max-w-[46rem] text-sm text-ink-soft">Angles are read from the 3D figure, not from you. Each movement was built from the written technique and kept inside common joint limits. Healthy people differ in how far they move (<Cite refs={["soucie-2011"]} />), so your range may be smaller or larger. It has not been reviewed by a physiotherapist or coach.</p>
        </>
      )}
    </div>
  );
}

function Role({ color, name, ids }: { color: string; name: string; ids: MuscleId[] }) {
  if (!ids.length) return null;
  return (
    <div className="grid grid-cols-[0.875rem_5rem_1fr] items-baseline gap-2">
      <span className="size-3 translate-y-px rounded-full" style={{ background: color }} aria-hidden="true" />
      <dt className="text-sm text-ink-soft">{name}</dt>
      <dd>{ids.map((id, i) => <span key={id}>{i > 0 && ", "}<Link className="link" href={`/body?muscle=${id}`}>{MUSCLE_BY_ID[id].name}</Link></span>)}</dd>
    </div>
  );
}
