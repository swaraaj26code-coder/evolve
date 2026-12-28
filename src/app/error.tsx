"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <PageHeader title="This page did not load"><p>Your saved answers are safe in this browser. Try again, or go back to Today.</p></PageHeader>
      <div className="flex gap-3"><Button onClick={retry}>Try again</Button><ButtonLink look="secondary" href="/today">Go to Today</ButtonLink></div>
    </>
  );
}
