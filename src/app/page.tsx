import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/layout/wordmark";
import { ButtonLink } from "@/components/ui/button";
import { EXERCISES } from "@/data/exercises";
import { FOODS } from "@/data/foods";
import { buildPlan } from "@/domain/plan";
import { resolveProfile } from "@/domain/resolve";
import { CLAIMS, REFERENCE_BY_ID, REFERENCES } from "@/research";

export const metadata: Metadata = {
  title: { absolute: "Evolve: training, food and recovery in one plan" },
  description: "A weekly plan for lifting, eating and sleeping, with the source and the uncertainty shown beside every number.",
};

const n = (v: number) => Math.round(v).toLocaleString("en-IN");
const H2 = "text-[1.5rem] leading-[1.2] font-semibold tracking-[-0.04em] sm:text-[2rem] sm:leading-[1.25] lg:text-[2.5rem] lg:leading-[1.2]";
const SECTION = "border-t border-line py-16 lg:py-24";
const LEDE = "mt-4 max-w-[36rem] text-base text-ink-soft sm:text-lg";

const PARTS = [
  { href: "/training", name: "Training", text: "Sessions built from the days and equipment you have. Log a set and the next one tells you what to lift." },
  { href: "/nutrition", name: "Food", text: "Seven days of Maharashtrian meals, weighed to your targets, with a priced shopping list." },
  { href: "/recovery", name: "Recovery", text: "Three questions each morning. A short night takes sets off the day’s session." },
  { href: "/body", name: "Body", text: "A 3D figure from a medical atlas that shows which muscles your own log has reached." },
];
const SHOWN = ["t-volume", "t-frequency", "n-protein-quality"];

export default function HomePage() {
  const { energy, macros } = buildPlan(resolveProfile({ age: 30, sex: "male", heightCm: 175, weightKg: 70 }), 1);
  const rows = [
    ["Energy", `${n(energy.target)} kcal`, `${n(energy.maintenance.low)} to ${n(energy.maintenance.high)}`],
    ["Protein", `${n(macros.protein.mid)} g`, `${n(macros.protein.low)} to ${n(macros.protein.high)}`],
    ["Fat", `${n(macros.fat.mid)} g`, `${n(macros.fat.low)} to ${n(macros.fat.high)}`],
  ];
  const claims = CLAIMS.filter((c) => SHOWN.includes(c.id));

  return (
    <div className="[overflow-wrap:anywhere]">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <Wordmark />
        <nav aria-label="Main" className="flex gap-6 text-sm">
          <Link className="flex min-h-11 items-center text-ink-soft hover:text-ink" href="/research">Research</Link>
          <Link className="flex min-h-11 items-center text-ink-soft hover:text-ink" href="/today">Open the app</Link>
        </nav>
      </header>

      <section className="py-16 sm:py-24 lg:py-32">
        <h1 className="max-w-[48rem] text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.04em] sm:text-[3rem] sm:leading-none lg:text-[4rem]">Training, food and sleep in one weekly plan.</h1>
        <p className="mt-6 max-w-[36rem] text-lg text-ink-soft sm:text-[1.25rem] sm:leading-[1.6]">Evolve works out what to lift, what to cook and when to stop for the night. Each number shows its likely range, and each piece of advice links to the study behind it.</p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-4">
          <ButtonLink href="/start">Set up your plan</ButtonLink>
          <ButtonLink href="/today" look="secondary">Look around first</ButtonLink>
        </div>
      </section>

      <section className={`${SECTION} grid gap-x-16 gap-y-10 lg:grid-cols-2`}>
        <div className="min-w-0">
          <h2 className={H2}>A number should admit what it doesn’t know.</h2>
          <p className={LEDE}>Energy equations can miss by a tenth or more. Evolve gives you a target to start from, the range around it, and two weeks of weigh-ins to correct it.</p>
        </div>
        <table className="w-full self-start text-left">
          <caption className="caption-bottom pt-4 text-left text-sm text-ink-soft">Example: a man of 30, 175 cm and 70 kg. Everything else is assumed until he answers.</caption>
          <thead className="text-sm text-ink-soft"><tr><th className="pb-3 font-normal">Each day</th><th className="pb-3 text-right font-normal">Target</th><th className="pb-3 text-right font-normal">Range</th></tr></thead>
          <tbody>
            {rows.map(([name, target, range]) => (
              <tr key={name} className="border-t border-line align-baseline">
                <th scope="row" className="py-4 pr-3 font-normal">{name}</th>
                <td className="nums py-4 text-right text-lg font-semibold text-forest sm:text-2xl sm:tracking-[-0.03em]">{target}</td>
                <td className="nums py-4 pl-3 text-right text-sm text-ink-soft">{range}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className={SECTION}>
        <h2 className={H2}>Four parts that read each other.</h2>
        <p className={LEDE}>Change your working hours and dinner moves. Swap a meal and the shopping list follows.</p>
        <ul className="mt-12 grid gap-x-16 sm:grid-cols-2">
          {PARTS.map((p) => (
            <li key={p.href} className="min-w-0 border-t border-line py-6">
              <h3 className="text-lg font-semibold tracking-[-0.02em]"><Link className="underline decoration-line-strong underline-offset-4 hover:decoration-forest hover:text-forest" href={p.href}>{p.name}</Link></h3>
              <p className="mt-2 max-w-[28rem] text-ink-soft">{p.text}</p>
            </li>
          ))}
        </ul>
        <p className="nums mt-6 text-sm text-ink-soft">{EXERCISES.length} exercises, {FOODS.length} foods.</p>
      </section>

      <section className={SECTION}>
        <h2 className={H2}>Read the evidence, and the case against it.</h2>
        <p className={LEDE}>{CLAIMS.length} claims rest on {REFERENCES.length} sources. Each one carries its strongest objection.</p>
        <ul className="mt-12">
          {claims.map((c) => (
            <li key={c.id} className="grid gap-x-16 gap-y-3 border-t border-line py-8 lg:grid-cols-2">
              <p className="min-w-0 text-lg font-medium tracking-[-0.01em]">{c.claim}</p>
              <div className="min-w-0 text-ink-soft">
                <p>{c.counter}</p>
                <p className="mt-3 flex flex-wrap gap-x-4 text-sm">
                  {c.refs.map((id) => <Link key={id} className="link" href={`/research/${id}`}>{REFERENCE_BY_ID[id].authors.split(/[ ,]/)[0]} {REFERENCE_BY_ID[id].year}</Link>)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={SECTION}>
        <h2 className={H2}>Start with what you know.</h2>
        <p className={LEDE}>Five short steps, about four minutes. Leave blanks where you’re unsure. Your answers stay in this browser unless you make an account.</p>
        <div className="mt-8"><ButtonLink href="/start" className="w-full sm:w-auto">Set up your plan</ButtonLink></div>
      </section>

      <footer className="border-t border-line pt-8 text-sm text-ink-soft">
        <p className="max-w-[44rem]">Evolve gives general guidance. It does not diagnose, and no clinician has reviewed it. See a doctor about symptoms, pregnancy, medicines or a known condition.</p>
      </footer>
    </div>
  );
}
