import type { Metadata } from "next";
import Link from "next/link";
import { StressTests } from "@/components/research/stress";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Stress tests" };

export default function TestsPage() {
  return (
    <>
      <p className="mb-4 text-sm"><Link className="link" href="/research">Research lab</Link></p>
      <PageHeader title="How this plan can go wrong"><p>Each one is run through your own numbers. Change your profile and the results change too. The warning signs are general advice, not a diagnosis.</p></PageHeader>
      <StressTests />
    </>
  );
}
