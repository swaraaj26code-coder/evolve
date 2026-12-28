"use client";

import { Loading } from "@/components/ui/states";
import { FOOD_BY_ID, FOODS } from "@/data/foods";
import { costPer20gProtein } from "@/domain/cost";
import { usePlan } from "@/store/use-plan";

const GROUPS = ["Eggs", "Pulses", "Dairy"];

export function ProteinCost() {
  const view = usePlan();
  if (!view) return <Loading />;
  const candidates = FOODS.filter((f) => GROUPS.includes(f.group) || ["tofu", "soy-chunks", "peanuts", "besan"].includes(f.id)).filter((f) => f.id !== "egg-white");
  const priced = candidates.map((f) => ({ id: f.id, cost: costPer20gProtein(f.id, view.state.prices) })).filter((x): x is { id: string; cost: number } => x.cost !== null).sort((a, b) => a.cost - b.cost);
  const missing = candidates.filter((f) => !priced.some((p) => p.id === f.id));
  const max = Math.max(...priced.map((p) => p.cost));
  return (
    <>
      <table className="w-full max-w-3xl">
        <thead className="sr-only"><tr><th>Food</th><th>Raw amount</th><th>Cost</th></tr></thead>
        <tbody>{priced.map(({ id, cost }) => { const f = FOOD_BY_ID[id]; const g = 2000 / (f.per100.protein ?? 1); return <tr key={id}><th scope="row" className="w-44 py-1.5 pr-3 text-left text-sm font-normal">{f.name}</th><td className="type-data w-24 pr-4 text-sm text-ink-soft">{id === "egg" ? `${(g / 50).toFixed(0)} eggs` : `${Math.round(g)} ${id === "milk" ? "ml" : "g"}`}</td><td><div className="flex items-center gap-3"><div className="h-2.5 rounded-r-[4px] bg-leaf" style={{ width: `${(cost / max) * 75}%` }} /><span className="type-data text-sm">₹{Math.round(cost)}</span></div></td></tr>; })}</tbody>
      </table>
      <p className="mt-4 max-w-[42rem] text-sm text-ink-soft">Pulses look cheapest, but their protein is less complete and less well absorbed than that of eggs, milk or soy, so the plan mixes them. No checked price for {missing.map((f) => f.name.toLowerCase()).join(", ")}. Add yours on the shopping list and they appear here.</p>
    </>
  );
}
