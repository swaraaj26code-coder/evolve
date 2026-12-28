import type { Metadata } from "next";
import Link from "next/link";
import { StatusMark } from "@/components/evidence/status-mark";
import { Library } from "@/components/research/library";
import { PageHeader, Section } from "@/components/ui/page-header";
import { PRICE_SOURCES } from "@/data/prices";
import { EVIDENCE_LABEL, EVIDENCE_STATUS, STATUS_LABEL, STATUS_MEANING, type EvidenceLevel, type Status } from "@/models/status";
import { ACCESS_LABEL, CLAIMS, OPEN_QUESTIONS, REFERENCES } from "@/research";
import labels from "@/research/labels.json";
import review from "@/research/review.json";

export const metadata: Metadata = { title: "Research lab" };

export default function ResearchPage() {
  const full = REFERENCES.filter((r) => r.access === "full-text").length;
  const entries = REFERENCES.map((r) => ({ id: r.id, label: (labels as Record<string, string>)[r.id], title: r.title, journal: r.journal, type: r.type.replaceAll("-", " "), topic: r.topic, confidence: r.confidence.replace("-", " "), access: ACCESS_LABEL[r.access] ?? r.access })).sort((a, b) => a.label.localeCompare(b.label));
  const levels = Object.entries(EVIDENCE_LABEL) as [EvidenceLevel, string][];
  return (
    <>
      <PageHeader title="Research lab"><p>{REFERENCES.length} sources stand behind this plan. {full} were read in full and the rest as summaries or official pages, and each one says which.</p></PageHeader>
      <Section title="How to read the marks">
        <div className="grid gap-x-14 gap-y-8 md:grid-cols-2">
          <dl><dt className="mb-2 font-medium">Beside a number</dt>{(Object.keys(STATUS_LABEL) as Status[]).map((s) => <dd key={s} className="border-t border-line py-2.5"><StatusMark status={s} text className="font-medium" /><p className="text-sm text-ink-soft">{STATUS_MEANING[s]}</p></dd>)}</dl>
          <dl><dt className="mb-2 font-medium">Beside a claim</dt>{levels.map(([l, label]) => <dd key={l} className="flex justify-between border-t border-line py-2.5"><StatusMark status={EVIDENCE_STATUS[l]} label={label} text /><span className="nums text-sm text-ink-soft">{CLAIMS.filter((c) => c.status === l).length} claims</span></dd>)}</dl>
        </div>
      </Section>
      <Section title="Stress tests" lead="Too little sleep, missed meals, low iron, no progress: thirteen failures run through your own numbers."><Link className="link font-medium" href="/research/tests">Open the stress tests</Link></Section>
      <Section id="review" title="Independent review" lead="Two separate reviewers checked the plan before release. One reopened the original papers. The other argued against every recommendation. Both were AI agents, not clinicians.">
        <ul className="max-w-4xl border-t border-line">{review.items.map((i) => <li key={i.finding} className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:grid-cols-[7rem_1fr]"><span className="text-sm font-medium text-ink-soft">{i.outcome}</span><div><p>{i.finding}</p><p className="text-sm text-ink-soft">{i.action}</p></div></li>)}</ul>
      </Section>
      <Section title="Still open" lead="Questions the studies do not settle."><ul className="max-w-[42rem] list-disc space-y-2 pl-5">{OPEN_QUESTIONS.map((q) => <li key={q}>{q}</li>)}</ul></Section>
      <Section id="food-data" title="Food and price data">
        <ul className="max-w-[42rem] space-y-3">
          <li><span className="font-medium">Nutrients:</span> Indian Food Composition Tables 2017, National Institute of Nutrition, Hyderabad. Tofu, soy chunks, vitamin B12 and choline come from the United States food database, release SR28.</li>
          <li><span className="font-medium">Corrected values:</span> the Indian table lists far too much vitamin B6 in egg white and an unlikely vitamin A value for dates, so the United States figures replace them. Vitamin D2 listed for plants is not counted.</li>
          {Object.values(PRICE_SOURCES).map((p) => <li key={p.url}><span className="font-medium">Prices:</span> <a className="link" href={p.url} target="_blank" rel="noreferrer">{p.name}</a>, read {p.date}.</li>)}
        </ul>
      </Section>
      <Section id="library" title="All sources"><Library entries={entries} /></Section>
    </>
  );
}
