import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { refLabel } from "@/components/evidence/cite";
import { StatusMark } from "@/components/evidence/status-mark";
import { PageHeader, Section } from "@/components/ui/page-header";
import { EVIDENCE_LABEL, EVIDENCE_STATUS } from "@/models/status";
import { ACCESS_LABEL, CLAIMS, linkFor, REFERENCE_BY_ID, REFERENCES } from "@/research";

export const dynamicParams = false;
export const generateStaticParams = () => REFERENCES.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: PageProps<"/research/[id]">): Promise<Metadata> {
  return { title: refLabel((await params).id) };
}

export default async function SourcePage({ params }: PageProps<"/research/[id]">) {
  const r = REFERENCE_BY_ID[(await params).id];
  if (!r) notFound();
  const href = linkFor(r);
  const used = CLAIMS.filter((c) => c.refs.includes(r.id));
  const rows: [string, string | null | undefined][] = [["Type", r.type.replaceAll("-", " ")], ["Sample", r.sample], ["People", r.population], ["What was studied", r.exposure], ["Limits", r.limitations], ["Confidence", r.confidence], ["For you", r.applies], ["Funding", r.funding ?? "Not stated in what we read"], ["How much we read", ACCESS_LABEL[r.access] ?? r.access]];
  return (
    <>
      <p className="mb-4 text-sm"><Link className="link" href="/research#library">All sources</Link></p>
      <PageHeader title={refLabel(r.id)}><p>{r.title}</p></PageHeader>
      <p className="mb-10 text-sm text-ink-soft">{r.authors} <em>{r.journal}</em>, {r.year ?? "undated"}. {href && <a className="link break-all" href={href} target="_blank" rel="noreferrer">{r.doi ? `doi.org/${r.doi}` : href}</a>}{r.pmid && <>, <a className="link" href={`https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/`} target="_blank" rel="noreferrer">PubMed {r.pmid}</a></>}</p>
      <Section title="What it found"><p className="max-w-[42rem] text-lg">{r.finding}</p>
        <dl className="mt-8 max-w-3xl border-t border-line">{rows.map(([k, v]) => v && <div key={k} className="grid gap-x-6 border-b border-line py-3 sm:grid-cols-[11rem_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="first-letter:uppercase">{v}</dd></div>)}</dl>
      </Section>
      {used.length > 0 && <Section title="Where it is used"><ul className="max-w-[42rem] space-y-4">{used.map((c) => <li key={c.id}><StatusMark status={EVIDENCE_STATUS[c.status]} label={EVIDENCE_LABEL[c.status]} text className="text-sm text-ink-soft" /><p>{c.claim}</p></li>)}</ul></Section>}
    </>
  );
}
