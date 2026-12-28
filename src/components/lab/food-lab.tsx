"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Cite } from "@/components/evidence/cite";
import { StatusMark } from "@/components/evidence/status-mark";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { EmptyState, Loading } from "@/components/ui/states";
import { FOOD_BY_ID, FOODS } from "@/data/foods";
import { SLOTS } from "@/domain/food";
import { build, canWeighCooked, firstItem, fromMenu, METHOD_LABEL, methodsFor, tableState, type BuiltMeal } from "@/domain/meal-builder";
import { shortDate, WEEKDAYS, weekdayIndex, weekOf } from "@/domain/time";
import { NUTRIENT_UNIT, type FoodGroup, type MealSlot, type NutrientKey } from "@/models/food";
import type { BuildItem, CookMethod } from "@/models/log";
import { addIntake, planMeal, removeIntake, removeMeal, saveMeal } from "@/store/actions";
import { usePlan, type PlanView } from "@/store/use-plan";

const ThaliScene = dynamic(() => import("./thali-scene"), { ssr: false, loading: () => <p role="status" className="grid h-full place-items-center text-sm text-ink-soft">Setting the plate</p> });

const MAIN: [NutrientKey, string][] = [["kcal", "Energy"], ["protein", "Protein"], ["carb", "Carbohydrate"], ["fibre", "Fibre"], ["fat", "Fat"], ["sat", "Saturated fat"]];
const MORE: [string, [NutrientKey, string][]][] = [
  ["Essential fatty acids", [["la", "Linoleic acid (omega-6)"], ["ala", "Alpha-linolenic acid (omega-3)"], ["dha", "DHA (omega-3)"]]],
  ["Vitamins", [["vitA", "Vitamin A"], ["vitC", "Vitamin C"], ["vitD", "Vitamin D"], ["vitE", "Vitamin E"], ["vitK", "Vitamin K"], ["b1", "Thiamine (B1)"], ["b2", "Riboflavin (B2)"], ["b3", "Niacin (B3)"], ["b6", "Vitamin B6"], ["folate", "Folate"], ["b12", "Vitamin B12"], ["choline", "Choline"]]],
  ["Minerals", [["ca", "Calcium"], ["fe", "Iron"], ["zn", "Zinc"], ["mg", "Magnesium"], ["k", "Potassium"], ["na", "Sodium"], ["p", "Phosphorus"], ["se", "Selenium"]]],
];
const FIELD = "min-h-11 rounded-md border border-control bg-paper px-2.5";
const SMALL_FIELD = "min-h-10 rounded-sm border border-line-strong bg-paper px-2";
const num = (v: number) => (v >= 100 ? Math.round(v).toLocaleString("en-IN") : v >= 10 ? v.toFixed(0) : v.toFixed(v < 1 && v > 0 ? 2 : 1));
const GROUPS = [...new Set(FOODS.map((f) => f.group))] as FoodGroup[];

export function FoodLab() {
  const view = usePlan(), asked = useSearchParams().get("meal");
  if (!view) return <Loading label="Loading the food lab" lines={10} />;
  return <Bench key={asked ?? "new"} view={view} asked={asked} />;
}

function Bench({ view, asked }: { view: PlanView; asked: string | null }) {
  const { state, plan, today, profile } = view, menu = plan.menu[weekdayIndex(today)].meals;
  const opened = state.meals.find((m) => m.id === asked);
  const [items, setItems] = useState<BuildItem[]>(() => opened?.items ?? fromMenu(menu[1]));
  const [name, setName] = useState(() => opened?.name ?? menu[1].name);
  const [id, setId] = useState<string | undefined>(opened?.id);
  const [chosen, setChosen] = useState<number | null>(null), [versus, setVersus] = useState(""), [said, setSaid] = useState("");
  const meal = useMemo(() => build(items), [items]), numbers = !view.gentle && !state.hideCalories;
  const sources: { key: string; name: string; items: BuildItem[]; saved?: string }[] = [
    ...state.meals.map((m) => ({ key: m.id, name: m.name, items: m.items, saved: m.id })),
    ...menu.filter((m) => !m.saved).map((m) => ({ key: `menu-${m.slot}`, name: m.name, items: fromMenu(m) })),
  ];
  const other = sources.find((s) => s.key === versus);
  const change = (i: number, next: Partial<BuildItem>) => setItems((list) => list.map((x, k) => (k === i ? { ...x, ...next } : x)));
  const load = (key: string) => {
    const source = sources.find((x) => x.key === key);
    if (!source) return;
    setItems(source.items); setName(source.name); setId(source.saved); setChosen(null); setSaid("");
  };
  const allergies: string[] = profile.allergies.value, avoid = [...new Set(items.map((i) => FOOD_BY_ID[i.food]).filter((f) => f.tags.some((t) => allergies.includes(t))).map((f) => f.name.toLowerCase()))];
  const list = <ul className="border-t border-line">{items.map((i, k) => <li key={k} className="border-b border-line py-2">{FOOD_BY_ID[i.food].name}, {i.grams} g</li>)}</ul>;
  const ready = items.length > 0 && name.trim() !== "";

  return (
    <>
      <div className="grid gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <div className="min-w-0">
          <div className="-mx-5 h-[min(24rem,52svh)] sm:mx-0 lg:h-[min(30rem,calc(100dvh-16rem))]">
            {items.length > 0 ? <ThaliScene items={items} chosen={chosen} onPick={setChosen} fallback={list} /> : <div className="px-5 sm:px-0"><EmptyState title="An empty plate">Add a food to begin, or open one of today&rsquo;s meals.</EmptyState></div>}
          </div>
          <p className="mt-2 text-sm text-ink-soft">The plate is an illustration. Portions grow with the weight you enter, but only the weights count. Press a food to see its record.</p>
          <FoodRecord item={chosen === null ? null : (meal.items[chosen] ?? null)} />
        </div>

        <div className="min-w-0">
          <label className="block font-medium">Start from
            <select className={cx(FIELD, "mt-1.5 w-full font-normal")} value="" onChange={(e) => load(e.target.value)}>
              <option value="">Choose a meal</option>
              {state.meals.length > 0 && <optgroup label="Your saved meals">{state.meals.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>}
              <optgroup label="On today's menu">{sources.filter((s) => !s.saved).map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</optgroup>
            </select>
          </label>
          <label className="mt-4 block font-medium">Meal name<input className={cx(FIELD, "mt-1.5 w-full font-normal")} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></label>

          <h2 className="type-subheading mt-6">Ingredients</h2>
          <p className="mt-0.5 text-sm text-ink-soft">Set each cooking method to match your kitchen.</p>
          <ul className="mt-2 border-t border-line">
            {meal.items.map((item, i) => <Row key={`${item.food}-${i}-${items.length}`} item={item} active={i === chosen} onChange={(next) => change(i, next)} onOpen={() => setChosen(i)} onRemove={() => { setItems((l) => l.filter((_, k) => k !== i)); setChosen(null); }} />)}
          </ul>
          <AddFood full={items.length >= 24} onAdd={(food) => { setItems((l) => [...l, firstItem(FOOD_BY_ID[food])]); setChosen(items.length); }} />
          {avoid.length > 0 && <p role="alert" className="mt-3 rounded-md bg-terracotta-soft px-4 py-3 text-sm font-medium">This contains something you listed as an allergy: {avoid.join(", ")}. Take it out before you cook this.</p>}

          <Totals meal={meal} numbers={numbers} />

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Button disabled={!ready} onClick={() => { setId(saveMeal({ id, name: name.trim(), items })); setSaid(id ? "Changes saved." : "Meal saved."); }}>{id ? "Save changes" : "Save meal"}</Button>
            <Button look="secondary" disabled={!ready} onClick={() => { addIntake({ date: today, name: name.trim(), items }); setSaid("Added to what you ate today."); }}>I ate this today</Button>
            {id && <Button look="quiet" onClick={() => { setId(undefined); setName(`${name} (copy)`.slice(0, 120)); setSaid("This is now a copy. Save it to keep it."); }}>Make a copy</Button>}
            {id && <Button look="quiet" onClick={() => { removeMeal(id); setId(undefined); setSaid("Removed from your saved meals."); }}>Remove</Button>}
          </div>
          <p role="status" className="mt-3 text-sm font-medium">{said}</p>
        </div>
      </div>

      <section className="mt-14 border-t border-line pt-7">
        <h2 className="type-title">Compare</h2>
        <label className="mt-4 block max-w-md font-medium">This meal against
          <select className={cx(FIELD, "mt-1.5 w-full font-normal")} value={versus} onChange={(e) => setVersus(e.target.value)}><option value="">Choose a meal</option>{sources.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}</select>
        </label>
        {other && <Compare a={{ name, meal }} b={{ name: other.name, meal: build(other.items) }} numbers={numbers} />}
      </section>
      <WeekPlan view={view} />
      <Eaten view={view} />
    </>
  );
}

function Row({ item, active, onChange, onOpen, onRemove }: { item: BuiltMeal["items"][number]; active: boolean; onChange: (next: Partial<BuildItem>) => void; onOpen: () => void; onRemove: () => void }) {
  const { record } = item, methods = methodsFor(record), weighCooked = canWeighCooked(record, item.method) && record.yield !== 1;
  const [text, setText] = useState(String(item.grams));
  return (
    <li className={cx("border-b border-line py-3", active && "bg-mint/60")}>
      <div className="flex items-center gap-2">
        <button type="button" className="link min-h-11 min-w-0 grow text-left font-medium" onClick={onOpen}>{record.name}</button>
        <span className="relative shrink-0">
          <input className={cx(FIELD, "nums w-24 pr-7 text-right")} type="number" inputMode="decimal" min={0} max={5000} step={1} aria-label={`${record.name}, grams`} value={text}
            onChange={(e) => { setText(e.target.value); const g = Number(e.target.value); if (e.target.value !== "" && g >= 0 && g <= 5000) onChange({ grams: g }); }} onBlur={() => setText(String(item.grams))} />
          <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-sm text-ink-faint" aria-hidden="true">g</span>
        </span>
        <button type="button" onClick={onRemove} aria-label={`Remove ${record.name}`} className="grid size-11 shrink-0 place-items-center rounded-md text-ink-soft hover:text-ink"><svg viewBox="0 0 16 16" className="size-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg></button>
      </div>
      {(methods.length > 1 || weighCooked) && (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          {methods.length > 1 && (
            <select className={SMALL_FIELD} aria-label={`${record.name}, cooking method`} value={item.method}
              onChange={(e) => { const method = e.target.value as CookMethod; onChange({ method, basis: canWeighCooked(record, method) ? item.basis : firstItem(record).basis }); }}>
              {methods.map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
            </select>
          )}
          {weighCooked && <select className={SMALL_FIELD} aria-label={`${record.name}, weighed raw or cooked`} value={item.basis} onChange={(e) => onChange({ basis: e.target.value as BuildItem["basis"] })}><option value="raw">weighed raw</option><option value="cooked">weighed cooked</option></select>}
          {item.conversion && <span className="nums text-ink-soft">{item.conversion}</span>}
        </div>
      )}
    </li>
  );
}

function AddFood({ onAdd, full }: { onAdd: (food: string) => void; full: boolean }) {
  const [query, setQuery] = useState(""), [group, setGroup] = useState<FoodGroup | "">(""), q = query.trim().toLowerCase();
  const hits = q || group ? FOODS.filter((f) => (!group || f.group === group) && (!q || `${f.name} ${f.mr}`.toLowerCase().includes(q))) : [];
  if (full) return <p className="mt-4 text-sm text-ink-soft">A meal holds up to 24 ingredients.</p>;
  return (
    <div className="mt-4">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,9.5rem)] gap-2">
        <input type="search" className={FIELD} placeholder="Add a food" aria-label="Add a food by name, in English or Marathi" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className={FIELD} aria-label="Food group" value={group} onChange={(e) => setGroup(e.target.value as FoodGroup | "")}><option value="">All groups</option>{GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
      </div>
      {(q || group) && (
        <ul className="mt-2 max-h-64 overflow-y-auto rounded-md border border-line-strong bg-paper" aria-label="Foods found">
          {hits.map((f) => (
            <li key={f.id}>
              <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left hover:bg-mint" onClick={() => { onAdd(f.id); setQuery(""); setGroup(""); }}>
                <span>{f.name} <span lang="mr" className="text-sm text-ink-soft">{f.mr}</span></span><span className="type-data shrink-0 text-sm text-ink-soft">{num(f.per100.protein ?? 0)} g protein / 100 g</span>
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="px-3 py-3 text-ink-soft">Not in the food table. Try another name.</li>}
        </ul>
      )}
    </div>
  );
}

function Totals({ meal, numbers }: { meal: BuiltMeal; numbers: boolean }) {
  const { nutrition: n, gaps, vitaminC } = meal;
  const value = (key: NutrientKey) => <>{gaps[key] && <span className="text-sm font-normal text-ink-soft">at least </span>}{num(n[key])} {NUTRIENT_UNIT[key]}</>;
  return (
    <section aria-label="Nutrition of this meal" className="mt-7">
      <h2 className="type-subheading">In this meal</h2>
      <p className="mt-0.5 text-sm text-ink-soft"><StatusMark status="estimated" label="Calculated from food tables" text /></p>
      <dl className="mt-2 grid grid-cols-2 gap-x-6 border-t border-line">
        {MAIN.filter(([k]) => numbers || k !== "kcal").map(([k, label]) => <div key={k} className="border-b border-line py-2"><dt className="text-sm text-ink-soft">{label}</dt><dd className="nums text-lg font-semibold" data-nutrient={k}>{value(k)}</dd></div>)}
      </dl>
      <details className="mt-3">
        <summary className="link">Vitamins, minerals and essential fats</summary>
        {MORE.map(([title, rows]) => (
          <div key={title} className="mt-4">
            <h3 className="font-medium">{title}</h3>
            <dl className="mt-1 text-sm">
              {rows.map(([k, label]) => <div key={k} className="flex justify-between gap-4 border-t border-line py-1.5"><dt>{label}</dt><dd className="nums text-right">{k === "vitC" && vitaminC ? <>{num(vitaminC.low)} to {num(vitaminC.high)} mg after cooking</> : value(k)}</dd></div>)}
            </dl>
          </div>
        ))}
        {Object.keys(gaps).length > 0 && <p className="mt-3 text-sm text-ink-soft">&ldquo;At least&rdquo; means the table has no value for one of these foods, so the true amount is unknown and may be higher.</p>}
        {vitaminC && <p className="mt-2 text-sm text-ink-soft">The vitamin C range uses the losses reported for boiled vegetables, 10% to 71% (<Cite refs={["razzak-2023"]} />). Folate and other B vitamins also fall with cooking. No loss is taken off them here, so read them as upper figures.</p>}
      </details>
    </section>
  );
}

function FoodRecord({ item }: { item: BuiltMeal["items"][number] | null }) {
  if (!item) return null;
  const { record } = item, keys = Object.keys(NUTRIENT_UNIT) as NutrientKey[], empty = keys.filter((k) => record.per100[k] === undefined).length;
  const facts: [string, React.ReactNode][] = [
    ["Record", <code key="id">{record.id}</code>],
    ["Source", `${record.source}${record.source.startsWith("USDA") ? ". A United States value, used because the Indian table does not give this food" : ""}`],
    ["Values are for", `100 g of the edible part, ${tableState(record)}`],
    ["Raw to cooked", record.yield === 1 ? "No conversion is used" : `× ${record.yield}, a kitchen estimate. Your own pot can differ by a fifth`],
    ["Gaps", empty ? `${empty} of ${keys.length} values are missing in the table` : "None"],
  ];
  return (
    <section aria-live="polite" className="mt-5 border-t border-line pt-4">
      <h2 className="type-heading">{record.name} <span lang="mr" className="text-base font-normal text-ink-soft">{record.mr}</span></h2>
      <div className="mt-3 grid gap-x-10 gap-y-4 sm:grid-cols-2">
        <dl className="text-sm">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[7rem_1fr] gap-2 border-t border-line py-1.5"><dt className="text-ink-soft">{k}</dt><dd>{v}</dd></div>)}</dl>
        <table className="w-full self-start text-sm">
          <thead><tr className="text-ink-soft"><th className="py-1.5 text-left font-normal">Nutrient</th><th className="text-right font-normal">In your {item.grams} g</th><th className="text-right font-normal">Per 100 g</th></tr></thead>
          <tbody>{MAIN.filter(([k]) => k !== "kcal").map(([k, label]) => <tr key={k} className="border-t border-line"><th scope="row" className="py-1.5 text-left font-normal">{label}</th><td className="nums text-right font-medium">{num(item.nutrition[k])} g</td><td className="nums text-right text-ink-soft">{record.per100[k] === undefined ? "no value" : `${num(record.per100[k])} g`}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

function Compare({ a, b, numbers }: { a: { name: string; meal: BuiltMeal }; b: { name: string; meal: BuiltMeal }; numbers: boolean }) {
  const rows: [NutrientKey, string][] = [...MAIN.filter(([k]) => numbers || k !== "kcal"), ["fe", "Iron"], ["ca", "Calcium"], ["zn", "Zinc"], ["b12", "Vitamin B12"], ["folate", "Folate"], ["ala", "Omega-3 (ALA)"]];
  const cell = (m: BuiltMeal, k: NutrientKey) => `${m.gaps[k] ? "≥ " : ""}${num(m.nutrition[k])} ${NUTRIENT_UNIT[k]}`;
  return (
    <div className="mt-6 overflow-x-auto" tabIndex={0} role="region" aria-label="Comparison">
      <table className="w-full max-w-3xl text-left sm:min-w-[26rem]">
        <thead className="align-bottom text-sm"><tr><th className="pb-2 font-normal text-ink-soft">Nutrient</th><th className="w-[28%] pr-3 pb-2 font-medium">{a.name}</th><th className="w-[28%] pr-3 pb-2 font-medium">{b.name}</th><th className="pb-2 text-right font-normal text-ink-soft">Difference</th></tr></thead>
        <tbody>
          {rows.map(([k, label]) => {
            const d = a.meal.nutrition[k] - b.meal.nutrition[k], known = !a.meal.gaps[k] && !b.meal.gaps[k];
            return <tr key={k} className="border-t border-line"><th scope="row" className="py-2 pr-4 font-normal">{label}</th><td className="nums">{cell(a.meal, k)}</td><td className="nums">{cell(b.meal, k)}</td><td className="nums text-right text-ink-soft">{known ? `${d > 0 ? "+" : d < 0 ? "−" : ""}${num(Math.abs(d))}` : "not known"}</td></tr>;
          })}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-ink-soft">More is not always better. ≥ marks a total with a value missing from the table.</p>
    </div>
  );
}

function WeekPlan({ view }: { view: PlanView }) {
  const { state, today, plan } = view;
  return (
    <section id="week" className="mt-14 border-t border-line pt-7">
      <h2 className="type-title">This week&rsquo;s meals</h2>
      <p className="mt-2 max-w-[42rem] text-ink-soft">Swap any planned meal for one you saved. Today, the week, your targets and the shopping list follow.</p>
      {state.meals.length === 0 ? <div className="mt-5"><EmptyState title="No saved meals yet">Save a meal above and it can take any place in the week.</EmptyState></div> : (
        <ul className="mt-5 grid gap-x-12 md:grid-cols-2">
          {weekOf(today).map((date, i) => (
            <li key={date} className="border-t border-line py-4">
              <h3 className="font-medium">{WEEKDAYS[i]} <span className="nums text-sm font-normal text-ink-soft">{shortDate(date)}{date === today && ", today"}</span></h3>
              {SLOTS.map((slot, k) => (
                <label key={slot} className="mt-1.5 grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2 text-sm"><span className="text-ink-soft capitalize">{slot}</span>
                  <select className={cx(SMALL_FIELD, "w-full")} value={state.mealPlan[`${date}:${slot}`] ?? ""} onChange={(e) => planMeal(date, slot as MealSlot, e.target.value || null)}>
                    <option value="">{plan.menu[i].meals[k].saved ? "Back to the menu" : plan.menu[i].meals[k].name}</option>
                    {state.meals.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </label>
              ))}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-sm"><Link className="link" href="/week">See the whole week</Link></p>
    </section>
  );
}

function Eaten({ view }: { view: PlanView }) {
  const list = view.state.intake.filter((e) => e.date === view.today);
  if (list.length === 0) return null;
  return (
    <section className="mt-14 border-t border-line pt-7">
      <h2 className="type-title">Recorded from the lab today</h2>
      <ul className="mt-4 max-w-2xl border-t border-line">
        {list.map((e) => <li key={e.id} className="flex items-center justify-between gap-4 border-b border-line py-2"><span>{e.name} <span className="nums text-sm text-ink-soft">{num(build(e.items).nutrition.protein)} g protein</span></span><Button look="quiet" aria-label={`Remove ${e.name}`} onClick={() => removeIntake(e.id)}>Remove</Button></li>)}
      </ul>
    </section>
  );
}
