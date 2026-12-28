"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { Cite } from "@/components/evidence/cite";
import { cx } from "@/components/ui/cx";
import { Button } from "@/components/ui/button";
import { PROCESSES, type Process } from "@/data/processes";
import type { Clock } from "./process-scene";

const ProcessScene = dynamic(() => import("./process-scene"), { ssr: false, loading: () => <p role="status" className="grid h-full place-items-center text-sm text-ink-soft">Drawing the process</p> });
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `advice` is rendered on the server, so the research text is not shipped with the animation. */
export function ProcessPlayer({ advice }: { advice: Record<string, React.ReactNode> }) {
  const [id, setId] = useState(PROCESSES[0].id), [open, setOpen] = useState(false), process = PROCESSES.find((p) => p.id === id)!;
  return (
    <div>
      <div role="group" aria-label="Choose a process" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PROCESSES.map((p) => <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)} className={cx("min-h-11 rounded-md px-3 py-1.5 text-sm font-medium", p.id === id ? "bg-forest text-ivory" : "bg-shade text-ink-soft hover:text-ink")}>{p.name}</button>)}
      </div>
      <Player key={id} process={process} open={open} onOpen={() => setOpen(true)} />
      <div className="mt-8">{advice[process.claim]}</div>
    </div>
  );
}

function Player({ process, open, onOpen }: { process: Process; open: boolean; onOpen: () => void }) {
  const { steps } = process, [step, setStep] = useState(0), [playing, setPlaying] = useState(false);
  const clock = useMemo<Clock>(() => ({ at: 0.55, to: 1, playing: false }), []), next = useRef(0), whole = useRef(false);

  const show = (i: number) => {
    next.current = i;
    setStep(i);
    clock.to = i + 1;
    if (calm()) { clock.at = i + 1; clock.playing = false; setPlaying(false); }
    else { clock.at = i; clock.playing = true; setPlaying(true); }
    clock.redraw?.();
  };
  useEffect(() => {
    clock.onDone = () => {
      if (whole.current && next.current < steps.length - 1) { const i = ++next.current; setStep(i); clock.to = i + 1; clock.playing = true; clock.redraw?.(); }
      else { whole.current = false; setPlaying(false); }
    };
    return () => { clock.onDone = undefined; };
  }, [clock, steps.length]);

  const toggle = () => {
    if (playing) { clock.playing = false; whole.current = false; setPlaying(false); return; }
    if (clock.at < clock.to && clock.at > step) { whole.current = true; clock.playing = true; setPlaying(true); clock.redraw?.(); return; }
    whole.current = !calm();
    show(step === steps.length - 1 ? 0 : calm() ? step + 1 : step === 0 ? 0 : step + 1);
  };
  const names = [...new Map(process.actors.map((a) => [a.name, a.color]))];
  const plain = <p className="text-ink-soft">The steps beside this say the same in words.</p>;

  return (
    <div className="mt-6 grid gap-x-10 gap-y-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0">
        <div className="-mx-5 h-72 sm:mx-0 sm:h-[24rem] lg:h-[28rem]">
          {open ? <ProcessScene process={process} clock={clock} fallback={plain} /> : (
            <div className="grid h-full place-items-center rounded-md bg-shade px-6 text-center"><div><p className="mb-4 text-ink-soft">A 3D drawing of what happens in the {process.setting}.</p><Button onClick={onOpen}>Open the animation</Button></div></div>
          )}
        </div>
        {open && (
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid size-11 shrink-0 place-items-center rounded-full bg-forest text-ivory hover:bg-forest-deep"><svg viewBox="0 0 16 16" className="size-4" fill="currentColor" aria-hidden="true">{playing ? <path d="M3 2h3.500v12H3zM9.500 2H13v12H9.500z" /> : <path d="M4 2l9.500 6L4 14z" />}</svg></button>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="What the colours mean">{names.map(([name, color]) => <li key={name} className="flex items-center gap-1.5"><span className="size-3 rounded-full border border-line-strong" style={{ background: color }} aria-hidden="true" />{name}</li>)}</ul>
          </div>
        )}
      </div>
      <div>
        <h3 className="type-subheading">What is known</h3>
        <ol className="mt-2">
          {steps.map((s, i) => (
            <li key={s.title} className={cx("border-t border-line py-3 pl-3", open && i === step && "border-l-4 border-l-forest")}>
              {open ? <button type="button" className="link min-h-10 text-left font-medium" aria-current={i === step ? "step" : undefined} onClick={() => { whole.current = false; show(i); }}>{i + 1}. {s.title}</button> : <p className="font-medium">{i + 1}. {s.title}</p>}
              <p className="text-sm text-ink-soft">{s.text} <Cite refs={s.refs} /></p>
            </li>
          ))}
        </ol>
        <p className="mt-2 rounded-md bg-shade px-4 py-3 text-sm"><span className="font-medium">What the drawing simplifies.</span> {process.simplified} Colours, sizes, numbers and speed are illustrations.</p>
      </div>
    </div>
  );
}
