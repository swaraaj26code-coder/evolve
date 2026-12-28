import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExerciseHistory } from "@/components/studio/exercise-history";
import { Studio } from "@/components/studio/studio";
import { PageHeader, Section } from "@/components/ui/page-header";
import { EXERCISE_DETAILS } from "@/data/exercise-details";
import { EXERCISE_BY_SLUG, EXERCISES, PATTERN_LABEL } from "@/data/exercises";

export const dynamicParams = false;
export const generateStaticParams = () => EXERCISES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/training/exercises/[slug]">): Promise<Metadata> {
  return { title: EXERCISE_BY_SLUG[(await params).slug]?.name };
}

export default async function ExercisePage({ params }: PageProps<"/training/exercises/[slug]">) {
  const { slug } = await params;
  const e = EXERCISE_BY_SLUG[slug];
  const d = EXERCISE_DETAILS[slug];
  if (!e || !d) notFound();
  const others = EXERCISES.filter((x) => x.pattern === e.pattern && x.slug !== e.slug);
  const facts: [string, string][] = [
    ["What the joints do", d.joints],
    ["Range", `${e.reps.join(" to ")} ${e.unit === "reps" ? "repetitions" : e.unit}${e.perSide ? " each side" : ""}`],
    ["Rest", `${e.restSeconds} seconds`],
    ["Progress", e.stepKg ? `Reach the top of the range in every set, then add ${e.stepKg} kg.` : "Reach the top of the range in every set, then move to the harder version."],
  ];
  return (
    <>
      <p className="mb-4 text-sm"><Link className="link" href="/training#library">All exercises</Link></p>
      <PageHeader title={e.name}><p>{PATTERN_LABEL[e.pattern]}</p></PageHeader>
      <div className="mb-14"><Studio key={slug} exercise={e} steps={d.steps} /></div>
      <div className="grid gap-x-14 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <Section title="How to do it" lead={d.setup}>
            <ol className="list-decimal space-y-2 pl-5">{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </Section>
          <Section title="If it goes wrong">
            <dl className="space-y-4">{d.errors.map((x) => <div key={x.wrong}><dt className="font-medium">{x.wrong}</dt><dd className="text-ink-soft">{x.fix}</dd></div>)}</dl>
          </Section>
          <Section id="record" title="Your record"><ExerciseHistory slug={slug} /></Section>
          <Section title="Easier, harder and instead">
            <dl className="space-y-4">
              <div><dt className="font-medium">Easier</dt><dd className="text-ink-soft">{d.easier}</dd></div>
              <div><dt className="font-medium">Harder</dt><dd className="text-ink-soft">{d.harder}</dd></div>
              {others.length > 0 && <div><dt className="font-medium">Same movement, other equipment</dt><dd>{others.map((x, i) => <span key={x.slug}>{i > 0 && ", "}<Link className="link" href={`/training/exercises/${x.slug}`}>{x.name}</Link></span>)}</dd></div>}
            </dl>
            <p className="mt-6 text-sm text-ink-soft">Sharp or spreading pain is a reason to stop, not to push through. See a physiotherapist if it lasts more than a week or two.</p>
          </Section>
        </div>
        <dl className="self-start border-t border-line">
          {facts.map(([k, v]) => <div key={k} className="border-b border-line py-3"><dt className="text-sm text-ink-soft">{k}</dt><dd className="first-letter:uppercase">{v}</dd></div>)}
        </dl>
      </div>
    </>
  );
}
