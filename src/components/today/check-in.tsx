"use client";

import Link from "next/link";
import { NumberField } from "@/components/ui/field";
import { ScaleInput } from "@/components/ui/scale-input";
import { cx } from "@/components/ui/cx";
import { readiness } from "@/domain/recovery";
import { addDays } from "@/domain/time";
import type { DayLog } from "@/models/log";
import { updateDay } from "@/store/actions";

export function CheckIn({ days, today, askWeight }: { days: Record<string, DayLog>; today: string; askWeight: boolean }) {
  const log = days[today];
  const recent = Array.from({ length: 7 }, (_, i) => days[addDays(today, -1 - i)]);
  const advice = readiness(log, recent);
  const changes = advice.level !== "as-planned" && advice.level !== "no-check-in";

  return (
    <section aria-labelledby="morning-check-title">
      <h2 id="morning-check-title" className="type-heading">
        Morning check-in
      </h2>
      <div aria-live="polite" className={cx("mt-3 rounded-md px-4 py-3", changes ? "bg-terracotta-soft" : "bg-mint")}>
        <p className="font-semibold">{advice.title}</p>
        <p className="text-sm">{advice.text}</p>
      </div>
      <div className="mt-5 space-y-5">
        <NumberField
          id="sleep-hours"
          label="Sleep last night"
          unit="hours"
          min={0}
          max={14}
          step={0.5}
          value={log?.sleepHours}
          onValue={(v) => updateDay(today, { sleepHours: v === undefined ? undefined : Math.min(14, Math.max(0, v)) })}
        />
        <ScaleInput name="energy" label="Energy" low="flat" high="full" value={log?.energy} onValue={(v) => updateDay(today, { energy: v })} />
        <ScaleInput name="soreness" label="Muscle soreness" low="none" high="severe" value={log?.soreness} onValue={(v) => updateDay(today, { soreness: v })} />
        {askWeight && (
        <NumberField
          id="weight"
          label="Weight"
          hint="After the toilet, before breakfast. Three mornings a week is enough."
          unit="kg"
          min={30}
          max={250}
          step={0.1}
          value={log?.weightKg}
          onValue={(v) => updateDay(today, { weightKg: v })}
        />
        )}
      </div>
      <p className="mt-4 text-sm text-ink-faint">A plain rule, not a readiness score. How it works is on the{" "}
        <Link href="/recovery#check-in" className="link">
          Recovery page
        </Link>
        .
      </p>
    </section>
  );
}
