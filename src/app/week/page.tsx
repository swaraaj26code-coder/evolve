import type { Metadata } from "next";
import { WeekView } from "@/components/week/week-view";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Week" };

export default function WeekPage() {
  return (
    <>
      <PageHeader
        title="This week"
        actions={
          <>
            <ButtonLink href="/today" look="secondary" size="sm">Day view</ButtonLink>
            <ButtonLink href="/nutrition/shopping" look="secondary" size="sm">Shopping list</ButtonLink>
          </>
        }
      >
        <p>Training and meals together. The same week repeats until your phase changes.</p>
      </PageHeader>
      <WeekView />
    </>
  );
}
