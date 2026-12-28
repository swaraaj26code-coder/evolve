"use client";

import { Loading } from "@/components/ui/states";
import { FOOD_BY_ID } from "@/data/foods";
import { PRICE_SOURCES, PRICES } from "@/data/prices";
import { costOf, costOfList } from "@/domain/cost";
import { weekShopping } from "@/domain/food";
import { setPrice } from "@/store/actions";
import { usePlan } from "@/store/use-plan";

const amount = (id: string, g: number) => {
  if (id === "egg") return `${Math.round(g / 50)} eggs`;
  if (id === "egg-white") return `${Math.round(g / 33)} eggs, whites only`;
  const unit = id === "milk" ? ["ml", "l"] : ["g", "kg"];
  return g >= 1000 ? `${(g / 1000).toFixed(1)} ${unit[1]}` : `${Math.ceil(g / 10) * 10} ${unit[0]}`;
};

export function Shopping() {
  const view = usePlan();
  if (!view) return <Loading lines={10} />;
  const own = view.state.prices;
  const list = weekShopping(view.plan.menu);
  const { known, unpriced } = costOfList(list, own);
  const budget = view.profile.budgetPerDay.value;
  const groups = Map.groupBy([...list], ([id]) => FOOD_BY_ID[id].group);
  return (
    <>
      <p className="max-w-[44rem] text-lg">
        About <strong className="font-semibold">₹{Math.round(known).toLocaleString("en-IN")} for the week</strong>, or ₹{Math.round(known / 7)} a day, for the foods with a price. {unpriced.length} have no price we could check, so the real total is higher.
        {budget !== null && ` Your budget is ₹${budget} a day.`}
      </p>
      {[...groups].map(([group, items]) => (
        <section key={group} className="mt-10">
          <h2 className="type-heading">{group}</h2>
          <ul className="mt-3 border-t border-line">
            {items.map(([id, g]) => {
              const food = FOOD_BY_ID[id];
              const cost = costOf(id, g, own);
              const egg = id.startsWith("egg");
              return (
                <li key={id} className="grid grid-cols-[minmax(0,1fr)_8.75rem] items-center gap-x-4 gap-y-1 border-b border-line py-2.5 sm:grid-cols-[minmax(0,1fr)_9rem_5rem_9rem]">
                  <label className="flex items-center gap-3"><input type="checkbox" className="size-5 accent-forest" /><span>{food.name} <span lang="mr" className="ml-1 text-sm text-ink-soft">{food.mr}</span></span></label>
                  <span className="type-data text-right">{amount(id, g)}</span>
                  <span className="type-data pl-8 text-sm text-ink-soft sm:pl-0 sm:text-right">{cost === null ? "No price" : `₹${Math.round(cost)}`}</span>
                  {egg ? <span /> : (
                    <label className="flex items-center justify-end gap-1.5 text-sm whitespace-nowrap text-ink-soft">₹
                      <input type="number" min={0} inputMode="decimal" aria-label={`Your price for ${food.name}, rupees a kilogram`} placeholder={PRICES[id] ? String(Math.round(PRICES[id].perKg)) : "yours"} value={own[id] ?? ""} onChange={(e) => setPrice(id, e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)))} className="nums min-h-10 w-20 rounded-md border border-control bg-paper px-2 text-ink" />
                      a kg
                    </label>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div className="mt-10 max-w-[44rem] space-y-2 text-sm text-ink-soft">
        <p>Weights are what you eat, after peeling and trimming. Buy about a fifth more vegetables and fruit, and about a third more for banana, orange and papaya. Costs do not include that waste.</p>
        <p>Egg whites are costed as whole eggs. The yolks are good food: use them in place of whites on days with no other whole egg.</p>
        <p>Prices: {Object.values(PRICE_SOURCES).map((s, i) => <span key={s.url}>{i > 0 && "; "}<a className="link" href={s.url} rel="noreferrer" target="_blank">{s.name}</a>, {s.date}</span>)}. Your own prices replace these and stay in this browser.</p>
      </div>
    </>
  );
}
