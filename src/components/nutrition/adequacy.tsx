"use client";

import { Loading } from "@/components/ui/states";
import { cx } from "@/components/ui/cx";
import { adequacy, type Adequacy } from "@/domain/adequacy";
import { ALLOWANCES } from "@/research";
import { usePlan } from "@/store/use-plan";

const WORD: Record<Adequacy, string> = { meets: "Meets the allowance", between: "Above the average need", below: "Below" };
const HELP: Record<string, string> = {
  vitaminD: "Food rarely covers this. Sunlight does most of the work. Test before taking more than the allowance.",
  vitaminB12: "Milk and curd help most, because egg B12 is absorbed poorly. A blood test settles it.",
  zinc: "Pulses, nuts and seeds help. Soaking and sprouting pulses may help a little.",
  iron: "Add a vitamin C food, and keep tea an hour from meals.",
  calcium: "A glass of milk or a bowl of curd adds about 250 to 300 mg.",
  choline: "This is a United States figure. Europe uses 400 mg.",
  selenium: "Indian food tables vary widely with the soil, so this is the least certain figure here.",
};

export function AdequacyTable() {
  const view = usePlan();
  if (!view) return <Loading lines={10} />;
  const rows = adequacy(view.plan.average, ALLOWANCES, view.profile.sex.value);
  const f = (v: number) => (v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString("en-IN"));
  const short = rows.filter((r) => r.level === "below");
  return (
    <>
      <p className="mb-5 max-w-[42rem]">{short.length === 0 ? "The week's menu covers every allowance we can calculate." : `Below the target: ${short.map((r) => r.name.replace("ALA (plant omega-3)", "plant omega-3")).join(", ")}. This describes the menu. It does not mean you are deficient.`}</p>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Vitamins and minerals table">
        <table className="w-full text-left text-sm md:min-w-[36rem]">
          <thead><tr className="text-ink-soft"><th className="pb-2 font-normal">Nutrient</th><th className="pb-2 text-right font-normal">Menu, a day</th><th className="hidden pb-2 text-right font-normal md:table-cell">Average need</th><th className="pb-2 text-right font-normal">Allowance</th><th className="hidden pb-2 pl-8 font-normal md:table-cell">Result</th></tr></thead>
          <tbody>{rows.map((r) => {
            const result = <><span className={cx(r.level === "below" && "font-medium text-terracotta")}>{WORD[r.level]}</span>{r.level !== "meets" && HELP[r.key] && <p className="max-w-[20rem] font-normal text-ink-soft">{HELP[r.key]}</p>}</>;
            return <tr key={r.key} className="border-t border-line align-top"><th scope="row" className="py-2.5 pr-3 font-medium">{r.name}<span className="mt-0.5 block font-normal md:hidden">{result}</span></th><td className="type-data py-2.5 text-right">{f(r.amount)} {r.unit}</td><td className="type-data hidden py-2.5 text-right text-ink-soft md:table-cell">{r.ear ? f(r.ear) : "Not set"}</td><td className="type-data py-2.5 pl-3 text-right text-ink-soft">{f(r.rda)}</td><td className="hidden py-2.5 pl-8 md:table-cell">{result}</td></tr>;
          })}</tbody>
        </table>
      </div>
      <p className="mt-4 max-w-[42rem] text-sm text-ink-soft">Allowances: Indian Council of Medical Research and National Institute of Nutrition, 2020, for a sedentary adult. Choline and plant omega-3 use United States values. Values for vegetables and pulses are for raw food, so vitamin C and folate end up lower after cooking. Iodine depends on using iodised salt.</p>
    </>
  );
}
