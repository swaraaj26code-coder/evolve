import type { Metadata } from "next";
import { Suspense } from "react";
import { BodyExplorer } from "@/components/body/explorer";
import { BodyMap } from "@/components/training/body-map";
import { PageHeader } from "@/components/ui/page-header";
import { Loading } from "@/components/ui/states";

export const metadata: Metadata = { title: "Body" };

export default function BodyPage() {
  return (
    <>
      <PageHeader title="Body"><p>What each muscle does, how to train it, and what your own log says about it.</p></PageHeader>
      <Suspense fallback={<Loading lines={10} />}><BodyExplorer front={<BodyMap side="front" />} back={<BodyMap side="back" />} /></Suspense>
    </>
  );
}
