import type { Metadata } from "next";
import { Cite } from "@/components/evidence/cite";
import { PageHeader, Section } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/states";
import { NEVER, QUALITY_CHECKS, SUPPLEMENTS } from "@/research";

export const metadata: Metadata = { title: "Supplements" };

const CATEGORY = {
  A: ["Optional", "Good evidence for a clear use. You can do without them."],
  B: ["Depends on your situation", "Useful to fill a gap shown by a test, a diet or a health condition. For some people a doctor will call one of these necessary."],
  C: ["Not recommended: little to gain", "Weak or mixed evidence for a healthy adult who eats well."],
  D: ["Not recommended: skip", "Little benefit, or risks that outweigh it."],
} as const;

export default function SupplementsPage() {
  return (
    <>
      <PageHeader title="Supplements"><p>None of these is necessary for a healthy adult who eats enough. Food, training and sleep do nearly all the work, and most of what is sold adds nothing.</p></PageHeader>
      <div className="mb-12"><Alert tone="plain" title="Before you take anything">Ask a doctor or pharmacist first if you take medicines, are pregnant, or have kidney, liver, thyroid or heart disease. Do not take iron without a blood test. Doses below are the ones used in studies, not a prescription.</Alert></div>
      {(Object.keys(CATEGORY) as (keyof typeof CATEGORY)[]).map((c) => (
        <Section key={c} id={`group-${c.toLowerCase()}`} title={CATEGORY[c][0]} lead={CATEGORY[c][1]}>
          <ul>
            {SUPPLEMENTS.filter((s) => s.category === c).map((s) => (
              <li key={s.id} id={s.id} className="scroll-mt-24 border-t border-line py-5 first:border-0 first:pt-0">
                <div className="grid gap-x-10 gap-y-2 lg:grid-cols-[13rem_minmax(0,1fr)]">
                  <h3 className="type-subheading">{s.name}</h3>
                  <div className="max-w-[44rem]">
                    <p>{s.categoryReason}</p>
                    <p className="mt-1.5 text-sm"><span className="font-medium">Food first:</span> {s.foodFirst}</p>
                    <details className="mt-2 text-sm"><summary className="link">Dose, risks and evidence<span className="sr-only"> for {s.name}</span></summary>
                      <dl className="mt-3 space-y-2">{[["What it does", `${s.whatItDoes} ${s.mechanism}`], ["In people", s.humanEvidence], ["Dose used", s.dose], ["Risks", s.risks], ["Interactions", s.interactions], ["Keep an eye on", s.monitoring], ["If you stop", s.whenStopped], ["Fits your diet", s.dietFit]].map(([k, v]) => <div key={k} className="grid gap-x-4 sm:grid-cols-[8.5rem_1fr]"><dt className="font-medium">{k}</dt><dd className="text-ink-soft">{v}</dd></div>)}</dl>
                      <p className="mt-3"><span className="sr-only">Sources: </span><Cite refs={s.refs} /></p>
                    </details>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <Section id="never" title="Never"><ul className="max-w-4xl border-t border-line">{NEVER.map((n) => <li key={n.name} className="grid gap-x-10 border-b border-line py-4 sm:grid-cols-[13rem_1fr]"><h3 className="font-medium">{n.name}</h3><p>{n.reason} <span className="text-sm"><Cite refs={n.refs} /></span></p></li>)}</ul></Section>
      <Section id="quality" title="Checking a product in India" lead="An FSSAI licence means the business is registered. It does not mean the tub was tested."><ol className="grid gap-x-14 md:grid-cols-2">{QUALITY_CHECKS.map((q) => <li key={q.check} className="border-t border-line py-4"><h3 className="font-medium">{q.check}</h3><p>{q.how}</p><p className="text-sm text-ink-soft">{q.why} <Cite refs={q.refs} /></p></li>)}</ol></Section>
    </>
  );
}
