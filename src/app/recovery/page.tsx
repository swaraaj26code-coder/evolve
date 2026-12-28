import type { Metadata } from "next";
import { Claims } from "@/components/evidence/claims";
import { Evening, LoadHistory, MorningCheck } from "@/components/recovery/recovery-view";
import { PageHeader, Section } from "@/components/ui/page-header";
import { Cite } from "@/components/evidence/cite";
import { RECOVERY_PRACTICES } from "@/research";

export const metadata: Metadata = { title: "Recovery" };

export default function RecoveryPage() {
  return (
    <>
      <PageHeader title="Recovery"><p>Sleep first, then food, then easier days. Everything else is a detail.</p></PageHeader>
      <Section id="check-in" title="This morning" lead="Sleep under 6.5 hours, energy of 1 or 2, or soreness of 4 or 5 takes one set off each exercise. Under 5 hours means an easy day. Four such days in eight mean a lighter week. These cut-offs are our judgement, not a tested score."><MorningCheck /></Section>
      <Section id="evening" title="Your evening" lead="Worked back from the time you get up."><Evening /></Section>
      <Section id="habits" title="Recovery habits, in order">
        <ol className="max-w-4xl">{RECOVERY_PRACTICES.map((r) => <li key={r.id} className="grid gap-x-8 gap-y-1 border-t border-line py-4 sm:grid-cols-[11rem_1fr]"><h3 className="font-medium">{r.practice}</h3><div><p>{r.howMuch}</p><p className="text-sm text-ink-soft">{r.why} {r.evidence} <Cite refs={r.refs} /></p></div></li>)}</ol>
      </Section>
      <Section id="load" title="Training load" lead="Minutes multiplied by how hard the session felt."><LoadHistory /></Section>
      <Section id="evidence" title="What helps"><Claims ids={["r-sleep-performance", "r-sleep-muscle", "r-sleep-appetite", "r-evening-exercise", "r-soreness", "r-cold", "r-overtraining", "t-deload"]} /></Section>
    </>
  );
}
