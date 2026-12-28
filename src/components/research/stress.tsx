"use client";

import { Loading } from "@/components/ui/states";
import { stressTests } from "@/domain/simulate";
import { usePlan } from "@/store/use-plan";
import { EmptyState } from "@/components/ui/states";

export function StressTests() {
  const view = usePlan();
  if (!view) return <Loading lines={10} />;
  if (view.gentle) return <EmptyState title="Stress tests are off">Several of them simulate eating too little, so they stay hidden with the answers you gave.</EmptyState>;
  return (
    <ol>
      {stressTests(view.profile, view.plan).map((t) => (
        <li key={t.id} className="grid gap-x-12 gap-y-4 border-t border-line py-8 first:border-0 first:pt-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div><h2 className="type-heading">{t.title}</h2><p className="mt-2 text-ink-soft">{t.test}</p><p className="mt-2 text-lg">{t.result}</p></div>
          <dl className="space-y-2.5 text-sm">
            {[["Why it matters", t.biology], ["What you would notice", t.signs], ["What to change", t.adjust], ["When to see a doctor", t.doctor]].map(([k, v]) => <div key={k}><dt className="font-medium">{k}</dt><dd className="text-ink-soft">{v}</dd></div>)}
          </dl>
        </li>
      ))}
    </ol>
  );
}
