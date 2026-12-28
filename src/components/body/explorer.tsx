"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { Cite } from "@/components/evidence/cite";
import { cx } from "@/components/ui/cx";
import { Segmented } from "@/components/ui/segmented";
import { Loading } from "@/components/ui/states";
import { LANDMARKS } from "@/data/landmarks";
import { MUSCLES, MUSCLE_BY_ID } from "@/data/muscles";
import { coverage, EXPOSURE_COLOR, EXPOSURE_LABEL, type Exposure } from "@/domain/coverage";
import type { MuscleId } from "@/models/training";
import { usePlan } from "@/store/use-plan";
import type { Layer } from "@/three/anatomy";
import type { View } from "@/three/stage";
import { FlatBody } from "./flat-body";
import { MusclePanel } from "./muscle-panel";
import { MuscleSearch } from "./muscle-search";

const Waiting = () => <div className="grid h-full place-items-center" role="status"><div className="text-center"><div className="skeleton mx-auto h-56 w-24 rounded-full" aria-hidden="true" /><p className="mt-4 text-sm text-ink-soft">Loading the 3D figure</p></div></div>;
const BodyScene = dynamic(() => import("./body-scene"), { ssr: false, loading: Waiting });

const WHOLE = { tilt: 3, distance: 3.45, aim: 0.88, width: 1.15 };
const SIDES = { front: 12, side: 90, back: 192 } as const;
type Side = keyof typeof SIDES;
const TOOL = "min-h-10 rounded-sm bg-paper px-3 text-sm font-medium shadow-[0_0_0_1px_var(--color-line-strong)] hover:text-forest";

/** Camera height for each group: roughly head to foot. */
const HEIGHT: Partial<Record<MuscleId, number>> = { neck: 1.4, calves: 0.42, tibialis: 0.42, quads: 0.65, hamstrings: 0.65, adductors: 0.7, glutes: 0.85, "glute-med": 0.92, "hip-flexors": 0.85, forearms: 1.0, abs: 1.05, obliques: 1.08, erectors: 1.12 };

function near(id: MuscleId): View {
  return { turn: LANDMARKS[id].turn, tilt: 4, distance: 2.1, aim: HEIGHT[id] ?? 1.25, width: 1.2, key: `${id}${Date.now()}` };
}

export function BodyExplorer({ front, back }: { front: ReactNode; back: ReactNode }) {
  const plan = usePlan(), asked = useSearchParams().get("muscle");
  const start = asked && Object.hasOwn(MUSCLE_BY_ID, asked) ? (asked as MuscleId) : null;
  const [chosen, setChosen] = useState<MuscleId | null>(start), [layer, setLayer] = useState<Layer>("surface"), [mode, setMode] = useState<"anatomy" | "records">("anatomy"), [labels, setLabels] = useState(true);
  const [view, setView] = useState<View>(() => (start ? near(start) : { ...WHOLE, turn: SIDES.front }));
  const cover = useMemo(() => (plan ? coverage(plan.state, plan.today) : null), [plan]);

  function pick(id: MuscleId | null, move = true) {
    setChosen(id);
    if (id && move) setView(near(id));
    window.history.replaceState(null, "", id ? `?muscle=${id}` : window.location.pathname);
  }
  const look = (side: Side) => setView((v) => ({ ...WHOLE, turn: SIDES[side], key: `${v.key ?? ""}.` }));

  if (!plan || !cover) return <Loading label="Loading the body explorer" lines={10} />;
  const colors = mode === "records" ? (Object.fromEntries(MUSCLES.map((m) => [m.id, EXPOSURE_COLOR[cover[m.id].exposure]])) as Record<MuscleId, string>) : null;
  const flat = <FlatBody front={front} back={back} chosen={chosen} colors={colors} onPick={(m) => pick(m)} />;

  return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <Segmented label="What the colours show" value={mode} onValue={setMode} options={[{ value: "anatomy", label: "Anatomy" }, { value: "records", label: "My training" }]} />
          <Segmented label="Layer" value={layer} onValue={setLayer} options={[{ value: "surface", label: "Surface" }, { value: "deep", label: "Deep" }, { value: "skeleton", label: "Skeleton" }]} />
        </div>
        <div className="-mx-5 h-[min(34rem,72svh)] sm:mx-0 lg:h-[min(46rem,calc(100dvh-18rem))]">
          <BodyScene layer={layer} chosen={chosen} view={view} coverage={mode === "records" ? cover : null} labels={labels} onPick={(m) => pick(m, false)} fallback={flat}
            overlay={
              <div className="absolute inset-x-0 bottom-1 flex flex-wrap justify-center gap-1.5 px-2">
                {(Object.keys(SIDES) as Side[]).map((s) => <button key={s} type="button" className={cx(TOOL, "capitalize")} onClick={() => look(s)}>{s}</button>)}
                <button type="button" className={TOOL} onClick={() => { pick(null); look("front"); }}>Reset</button>
                <button type="button" className={TOOL} aria-pressed={labels} onClick={() => setLabels((on) => !on)}>{labels ? "Hide labels" : "Show labels"}</button>
              </div>
            } />
        </div>
        <p className="mt-3 text-sm text-ink-soft">Drag to turn, pinch or scroll to zoom, press a muscle to choose it. This is a reference figure from a medical atlas. It is not you, and it never changes with your training.</p>
        {mode === "records" && <Legend />}
        <details className="mt-5">
          <summary className="link font-medium">All muscle groups</summary>
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {MUSCLES.map((m) => (
              <li key={m.id}>
                <button type="button" aria-pressed={m.id === chosen} onClick={() => pick(m.id)} className={cx("flex min-h-10 items-center gap-2 rounded-sm px-2.5 text-sm", m.id === chosen ? "bg-forest text-ivory" : "bg-shade text-ink-soft hover:text-ink")}>
                  {mode === "records" && <span className="size-3 rounded-full border border-ink/25" style={{ background: EXPOSURE_COLOR[cover[m.id].exposure] }} aria-hidden="true" />}
                  {m.name}
                  {mode === "records" && <span className="sr-only">, {EXPOSURE_LABEL[cover[m.id].exposure]}</span>}
                  {mode === "records" && cover[m.id].recovery && <Mark kind="recovery" />}
                  {mode === "records" && cover[m.id].measured > 0 && <Mark kind="measured" />}
                </button>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <div className="min-w-0">
        <div className="mb-6"><MuscleSearch onPick={(m) => pick(m)} /></div>
        {chosen ? <MusclePanel id={chosen} cover={cover[chosen]} view={plan} onPick={(m) => pick(m)} /> : <Intro logged={Object.values(cover).filter((c) => c.exposure !== "none").length} />}
      </div>
    </div>
  );
}

function Intro({ logged }: { logged: number }) {
  return (
    <div>
      <h2 className="type-title">Pick a muscle</h2>
      <p className="mt-2 text-ink-soft">See what it does, how to train it, what you have logged for it and how it has felt.</p>
      <p className="mt-4">{logged ? `Your log reaches ${logged} of ${MUSCLES.length} muscle groups so far. Switch to My training to see which.` : "Log a session and My training will colour the muscles it worked. Until then it stays blank."}</p>
    </div>
  );
}

function Mark({ kind }: { kind: "recovery" | "measured" }) {
  return (
    <>
      <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{kind === "recovery" ? <path d="M1 6h2.500l1.500-4 2 8 1.500-4H11" strokeLinejoin="round" /> : <path d="M1 4h10v4H1zM4 4v2M7 4v2" />}</svg>
      <span className="sr-only">, {kind === "recovery" ? "recovery information available" : "progress measurement available"}</span>
    </>
  );
}

function Legend() {
  return (
    <div className="mt-4 border-t border-line pt-3 text-sm">
      <ul className="flex flex-wrap gap-x-6 gap-y-2">
        {(Object.keys(EXPOSURE_LABEL) as Exposure[]).map((e) => <li key={e} className="flex items-center gap-2"><span className="size-3.5 rounded-full border border-ink/25" style={{ background: EXPOSURE_COLOR[e] }} aria-hidden="true" />{EXPOSURE_LABEL[e]}</li>)}
        <li className="flex items-center gap-2"><Mark kind="recovery" />Recovery information available</li>
        <li className="flex items-center gap-2"><Mark kind="measured" />Progress measurement available</li>
      </ul>
      <p className="mt-2 text-ink-soft">Colours count the sets you logged. Under 4 sets in the last 7 days is limited, the low end of where new lifters start (<Cite refs={["currier-2026", "pelland-2026"]} />). They say nothing about how developed a muscle is.</p>
    </div>
  );
}
