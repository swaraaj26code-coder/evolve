import type { Metadata } from "next";
import Link from "next/link";
import { Claims } from "@/components/evidence/claims";
import { TrainingWeek, VolumeChart } from "@/components/training/training-week";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Section } from "@/components/ui/page-header";
import { EXERCISES, PATTERN_LABEL } from "@/data/exercises";
import type { Pattern } from "@/models/training";

export const metadata: Metadata = { title: "Training" };

const EQUIPMENT = { gym: "Gym", dumbbells: "Dumbbells", bodyweight: "No equipment" } as const;

export default function TrainingPage() {
  const patterns = Object.entries(PATTERN_LABEL) as [Pattern, string][];
  return (
    <>
      <PageHeader title="Training">
        <p>Every main muscle, trained through all the basic movements, with enough walking or easy cardio to look after your heart.</p>
      </PageHeader>
      <Section id="week" title="Your sessions"><TrainingWeek /></Section>
      <Section id="muscles" title="Muscles and what they do" lead="Turn the figure, look under the surface, and see which muscles your log has reached."><ButtonLink href="/body" look="secondary">Open the body explorer</ButtonLink></Section>
      <Section id="volume" title="Sets for each muscle" lead="Hard sets a week. A set counts one for the main muscles and a half for the helpers. About ten is a sound target for growth; strength needs fewer."><VolumeChart /></Section>
      <Section id="progress" title="Getting stronger over time" lead="Progress comes from adding a little, then recovering from it. Your session log works out the next step for each exercise.">
        <ol className="mb-10 max-w-[42rem] list-decimal space-y-2 pl-5">
          <li>Start with a weight you can move well for the lowest number in the range.</li>
          <li>Keep the weight and add repetitions until every set reaches the highest number.</li>
          <li>Add the smallest step of weight and go back to the lowest number.</li>
          <li>If you fall below the range with nothing in reserve, go about 8% lighter and build again.</li>
        </ol>
        <Claims ids={["t-overload", "t-volume", "t-load", "t-failure", "t-rest", "t-rom", "t-deload"]} />
      </Section>
      <Section id="aerobic" title="Heart and lungs"><Claims ids={["t-aerobic-dose", "t-concurrent", "t-steps", "t-sitting"]} /></Section>
      <Section id="safety" title="Joints, tendons and safety"><Claims ids={["t-injury", "t-warmup-stretch", "t-tendon", "t-bone"]} /></Section>
      <Section id="library" title="All exercises" lead="Each has setup, steps, joint actions, common errors, and an easier and a harder version.">
        <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {patterns.map(([pattern, label]) => {
            const list = EXERCISES.filter((e) => e.pattern === pattern);
            return list.length ? (
              <section key={pattern}>
                <h3 className="type-subheading">{label}</h3>
                <ul className="mt-2 space-y-1.5 border-t border-line pt-2.5">
                  {list.map((e) => <li key={e.slug} className="flex justify-between gap-3"><Link className="link" href={`/training/exercises/${e.slug}`}>{e.name}</Link><span className="shrink-0 text-sm text-ink-soft">{EQUIPMENT[e.equipment]}</span></li>)}
                </ul>
              </section>
            ) : null;
          })}
        </div>
      </Section>
    </>
  );
}
