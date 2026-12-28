import type { Metadata } from "next";
import { Suspense } from "react";
import { Baseline } from "@/components/start/baseline";
import { PageHeader } from "@/components/ui/page-header";
import { Loading } from "@/components/ui/states";

export const metadata: Metadata = { title: "Baseline" };

export default function StartPage() {
  return (
    <>
      <PageHeader title="Baseline">
        <p>Five short steps and a review, about four minutes. The plan changes as soon as you finish.</p>
      </PageHeader>
      <Suspense fallback={<Loading label="Loading your answers" lines={6} />}>
        <Baseline />
      </Suspense>
    </>
  );
}
