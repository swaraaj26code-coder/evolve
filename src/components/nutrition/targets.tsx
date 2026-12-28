"use client";

import { Cite } from "@/components/evidence/cite";
import { StatusMark } from "@/components/evidence/status-mark";
import { EmptyState, Loading } from "@/components/ui/states";
import type { TargetReason } from "@/domain/energy";
import { usePlan } from "@/store/use-plan";

const REASONS: Record<TargetReason, string> = {
  "hold-unknown": "Your goal is not set, so the plan holds your weight.",
  "hold-chosen": "You want to get stronger at about your present weight, so the target equals what you use.",
  gain: "A small surplus of about 200 kcal. Larger ones mostly add fat.",
  lose: "About 350 kcal below what you use, with more protein to protect muscle.",
  "lose-not-needed": "Your weight and waist give no reason to eat less, so the plan holds your weight.",
  underweight: "Your weight is low for your height, so the plan adds about 250 kcal. Please also see a doctor.",
  "waist-high": "Your waist is at or above half your height, so the plan holds weight while you train.",
  "not-suitable": "Held at maintenance. This plan is not designed for your situation; see a professional.",
};

export function Targets() {
  const view = usePlan();
  if (!view) return <Loading lines={6} />;
  if (view.gentle) return <EmptyState title="Targets are switched off">You told us about an eating disorder, so Evolve shows no calorie or body numbers. The meals below still work as ideas. Please choose amounts with your doctor or dietitian.</EmptyState>;
  const { energy: e, macros: m, average: a } = view.plan;
  const n = (v: number) => Math.round(v).toLocaleString("en-IN");
  const rows: [string, string, string, string][] = [
    ["Protein", `${n(m.protein.mid)} g`, `${n(m.protein.low)} to ${n(m.protein.high)} g`, `${n(a.protein)} g`],
    ["Carbohydrate", `${n(m.carb.mid)} g`, `${n(m.carb.low)} to ${n(m.carb.high)} g`, `${n(a.carb)} g`],
    ["Fat", `${n(m.fat.mid)} g`, `${n(m.fat.low)} to ${n(m.fat.high)} g`, `${n(a.fat)} g`],
    ["Fibre", `${n(m.fibre.mid)} g`, `At least ${n(m.fibre.low)} g`, `${n(a.fibre)} g`],
  ];
  if (!view.state.hideCalories) rows.unshift(["Energy", `${n(e.target)} kcal`, `${n(e.maintenance.low)} to ${n(e.maintenance.high)} kcal to hold weight`, `${n(a.kcal)} kcal`]);
  return (
    <>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Daily targets">
        <table className="w-full text-left sm:min-w-[34rem]">
          <thead><tr className="text-sm text-ink-soft"><th className="pb-2 font-normal">Each day</th><th className="pb-2 font-normal">Target <StatusMark status="estimated" /></th><th className="hidden pb-2 font-normal sm:table-cell">Sensible range</th><th className="pb-2 font-normal">This week&rsquo;s menu</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line"><th scope="row" className="py-3 pr-3 font-medium">{r[0]}</th><td className="type-data py-3 pr-3 font-semibold">{r[1]}<span className="block text-sm font-normal text-ink-soft sm:hidden">{r[2]}</span></td><td className="type-data hidden py-3 text-ink-soft sm:table-cell">{r[2]}</td><td className="type-data py-3">{r[3]}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-4 max-w-[42rem]">{REASONS[e.reason]} {m.protein.mid - a.protein > 8 && "The menu stops short of the protein target; an extra serving from the swaps below closes the gap."}</p>
      {!view.state.hideCalories && (
        <details className="mt-5 max-w-[42rem] border-t border-line pt-4">
          <summary className="link font-medium">How the energy target was worked out</summary>
          <dl className="mt-3 space-y-2">
            {[["At rest", `${n(e.resting.mid)} kcal, by the Mifflin-St Jeor equation${e.sexKnown ? "" : ", midway between the sexes"}`], ["Daily life", `× ${e.factor}, for about ${n(view.profile.steps.value)} steps (${view.profile.steps.origin === "given" ? "your figure" : "assumed"})`], ["Strength training", `+ ${n(e.strength)} kcal a day, averaged over the week`], ["Cardio", `+ ${n(e.aerobic)} kcal a day, averaged over the week`], ["Goal", `${e.change >= 0 ? "+" : "−"} ${Math.abs(e.change)} kcal`]].map(([k, v]) => <div key={k} className="grid grid-cols-[9rem_1fr] gap-3"><dt className="text-ink-soft">{k}</dt><dd className="nums">{v}</dd></div>)}
          </dl>
          <p className="mt-3 text-sm text-ink-soft">An equation can miss by a tenth or more. Weigh in three mornings a week. If the two-week trend drifts more than 0.25 kg a week from your goal, change food by 100 to 200 kcal and wait two weeks. <Cite refs={["mifflin-1990", "sinha-2021", "herrmann-2024"]} /></p>
        </details>
      )}
    </>
  );
}
