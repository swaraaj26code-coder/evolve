import type { Metadata } from "next";
import { Claims } from "@/components/evidence/claims";
import { Projection, RoadmapView } from "@/components/roadmap/roadmap-view";
import { JourneyRecord } from "@/components/roadmap/journey-record";
import { PageHeader, Section } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Journey" };

export default function RoadmapPage() {
  return (
    <>
      <PageHeader title="Journey"><p>Where the next year leads and what you have done so far. You move on when the checks are met, not because a date has passed.</p></PageHeader>
      <Section id="phases" title="Phases"><RoadmapView /></Section>
      <Section id="checkpoints" title="Weekly checkpoints" lead="Drawn only from what you recorded."><JourneyRecord /></Section>
      <Section title="What to expect" lead="Averages from trials. Your own result can sit well above or below them."><Claims ids={["t-novice-response", "n-recomposition"]} /></Section>
      <Section title="Where your weight could go" lead="The same plan run three ways, because the energy estimate can be off by a tenth."><Projection /></Section>
    </>
  );
}
