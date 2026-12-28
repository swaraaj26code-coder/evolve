"use client";

import Link from "next/link";
import { StatusMark } from "@/components/evidence/status-mark";
import { averagePressure, classifyEsc, latestWaist, weeklyTrend } from "@/domain/health";
import { addDays, shortDate } from "@/domain/time";
import type { EvolveState } from "@/models/log";
import type { Status } from "@/models/status";

interface Row {
  label: string;
  value: string | null;
  note: string;
  status: Status;
  href: string;
}

export function HealthStrip({ state, today }: { state: EvolveState; today: string }) {
  const back = Array.from({ length: 14 }, (_, i) => addDays(today, -i));
  const pressure = averagePressure(state.bloodPressure.filter((r) => r.date >= addDays(today, -6)));
  const weight = weeklyTrend(state.days, today, "weightKg", back);
  const pulse = weeklyTrend(state.days, today, "restingHr", back);
  const sleep = weeklyTrend(state.days, today, "sleepHours", back);
  const waist = latestWaist(state.waist);

  const rows: Row[] = [
    {
      label: "Blood pressure",
      value: pressure ? `${pressure.systolic}/${pressure.diastolic}` : null,
      note: pressure ? `${classifyEsc(pressure.systolic, pressure.diastolic).label}, 7-day average in mmHg` : "Two readings, morning and evening, for a week",
      status: pressure ? "verified" : "missing",
      href: "/health#blood-pressure",
    },
    {
      label: "Resting heart rate",
      value: pulse.recent ? `${Math.round(pulse.recent)}` : null,
      note: pulse.recent ? "beats a minute, 7-day average" : "Before getting up, once a week or more",
      status: pulse.recent ? "verified" : "missing",
      href: "/health#heart-rate",
    },
    {
      label: "Waist",
      value: waist ? `${waist.cm} cm` : null,
      note: waist ? `Measured ${shortDate(waist.date)}` : "Midway between the lowest rib and the hip bone",
      status: waist ? "verified" : "missing",
      href: "/health#waist",
    },
    {
      label: "Weight trend",
      value: weight.perWeek !== null ? (Math.abs(weight.perWeek) < 0.05 ? "Steady" : `${weight.perWeek > 0 ? "+" : "−"}${Math.abs(weight.perWeek).toFixed(1)} kg a week`) : weight.recent ? `${weight.recent.toFixed(1)} kg` : null,
      note: weight.perWeek !== null ? "This week's average against last week's" : weight.recent ? "Needs two weeks to show a trend" : "Three mornings a week, for two weeks",
      status: weight.perWeek !== null ? "verified" : weight.recent ? "uncertain" : "missing",
      href: "/health#weight",
    },
    {
      label: "Sleep",
      value: sleep.recent ? `${sleep.recent.toFixed(1)} h` : null,
      note: sleep.recent ? `Average of ${sleep.count} night${sleep.count === 1 ? "" : "s"} entered` : "From the morning check-in",
      status: sleep.recent ? "verified" : "missing",
      href: "/recovery",
    },
  ];

  return (
    <dl className="grid gap-x-8 sm:grid-cols-2 xl:grid-cols-5">
      {rows.map((row) => (
        <div key={row.label} className="border-t border-line py-4">
          <dt className="text-sm">
            <Link href={row.href} className="link">
              {row.label}
            </Link>
          </dt>
          <dd className="mt-1">
            <p className="type-heading nums">
              {row.value ?? <StatusMark status="missing" label="Not measured" text className="text-lg font-normal text-ink-soft [font-stretch:100%]" />}
            </p>
            <p className="mt-0.5 text-sm text-ink-soft">{row.note}</p>
          </dd>
        </div>
      ))}
    </dl>
  );
}
