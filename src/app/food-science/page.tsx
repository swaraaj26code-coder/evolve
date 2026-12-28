import type { Metadata } from "next";
import { Cite } from "@/components/evidence/cite";
import { Claims } from "@/components/evidence/claims";
import { StatusMark } from "@/components/evidence/status-mark";
import { ProcessPlayer } from "@/components/science/process-player";
import { PageHeader, Section } from "@/components/ui/page-header";
import { EVIDENCE_LABEL, EVIDENCE_STATUS } from "@/models/status";
import { PROCESSES } from "@/data/processes";
import { DIGESTION, INTERACTIONS, PROCESSING } from "@/research";

export const metadata: Metadata = { title: "Food science" };

const MATTERS = { yes: "Makes a real difference", sometimes: "Matters for some people", no: "Too small to plan around", unknown: "Not known" };
const lower = (s: string) => s[0].toLowerCase() + s.slice(1);
const verdict = (v: string) => (v in MATTERS ? v : "unknown");

export default function FoodSciencePage() {
  return (
    <>
      <PageHeader title="Food science"><p>Which foods help each other, which get in the way, and which famous pairings do not matter much.</p></PageHeader>
      <Section id="inside" title="Inside the body"><ProcessPlayer advice={Object.fromEntries(PROCESSES.map((p) => [p.claim, <Claims key={p.claim} ids={[p.claim]} />]))} /></Section>
      {Object.entries(MATTERS).map(([v, title]) => {
        const list = INTERACTIONS.filter((i) => verdict(i.clinicallyMeaningful) === v);
        return list.length > 0 && (
          <Section key={v} id={`matters-${v}`} title={title}>
            <ul>
              {list.map((i) => (
                <li key={i.id} id={i.id} className="scroll-mt-24 border-t border-line py-6 first:border-0 first:pt-0">
                  <h3 className="type-subheading">{i.foodA} with {lower(i.foodB)}</h3>
                  <div className="mt-2 grid gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
                    <div className="max-w-[42rem]">
                      <p className="text-lg">{i.recommendation}</p>
                      <p className="mt-2 text-ink-soft">{i.effect}</p>
                      <details className="mt-3 text-sm"><summary className="link">How it works, amounts and cautions</summary>
                        <dl className="mt-3 space-y-2">{[["Mechanism", i.mechanism], ["Amount and timing", i.quantityTiming], ["In practice", i.meaningNote], ["Caution", i.adverse], ["For you", i.relevance]].map(([k, t]) => t && <div key={k}><dt className="font-medium">{k}</dt><dd className="text-ink-soft">{t}</dd></div>)}</dl>
                      </details>
                    </div>
                    <div className="border-l-2 border-sage-soft pl-4 text-sm text-ink-soft"><StatusMark status={EVIDENCE_STATUS[i.evidence]} label={EVIDENCE_LABEL[i.evidence]} text className="font-medium text-ink" /><p className="mt-1">{i.humanData ? "Tested in people" : "Not tested in people"}</p><p className="mt-1.5"><Cite refs={i.refs} /></p></div>
                  </div>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
      <Section id="processing" title="Soaking, sprouting and cooking">
        <ul className="grid gap-x-14 md:grid-cols-2">{PROCESSING.map((p) => <li key={p.method} className="border-t border-line py-5"><h3 className="type-subheading">{p.method}</h3><p className="mt-1">{p.howTo}</p><p className="mt-2 text-sm text-ink-soft">{p.whatChanges} {p.humanEvidence}</p>{p.safety && <p className="mt-2 text-sm"><span className="font-medium">Safety:</span> {p.safety}</p>}<p className="mt-2 text-sm"><Cite refs={p.refs} /></p></li>)}</ul>
      </Section>
      <Section id="digestion" title="From plate to blood">
        <ol className="max-w-4xl">{DIGESTION.map((s) => <li key={s.stage} className="grid gap-x-8 gap-y-1 border-t border-line py-4 sm:grid-cols-[10rem_1fr]"><h3 className="font-medium">{s.stage}</h3><div><p>{s.whatHappens}</p><p className="text-sm text-ink-soft">Absorbed here: {lower(s.absorbedHere).replace(/\.$/, "")}. {s.practicalNote}</p></div></li>)}</ol>
      </Section>
      <Section id="ferments" title="Fermented food and vegetables"><Claims ids={["f-fermented", "f-idli-dosa", "f-legume-gas", "f-cooking-losses"]} /></Section>
    </>
  );
}
