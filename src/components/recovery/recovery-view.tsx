"use client";

import { CheckIn } from "@/components/today/check-in";
import { EmptyState, Loading } from "@/components/ui/states";
import { sessionLoad } from "@/domain/recovery";
import { buildDay } from "@/domain/schedule";
import { addDays, shortDate, toClock, weekdayIndex, weekOf } from "@/domain/time";
import { usePlan } from "@/store/use-plan";

export function MorningCheck() {
  const view = usePlan();
  if (!view) return <Loading />;
  return <div className="max-w-xl"><CheckIn days={view.state.days} today={view.today} askWeight={!view.gentle} /></div>;
}

export function Evening() {
  const view = usePlan();
  if (!view) return <Loading />;
  const events = buildDay(view.profile, view.plan, weekdayIndex(view.today)).filter((e) => ["dinner", "walk", "dim", "sleep", "caffeine"].includes(e.id));
  return <ol className="max-w-2xl border-t border-line">{events.map((e) => <li key={e.id} className="grid grid-cols-[4.5rem_1fr] border-b border-line py-3"><span className="type-data">{toClock(e.start)}</span><span>{e.title}</span></li>)}</ol>;
}

export function LoadHistory() {
  const view = usePlan();
  if (!view) return <Loading />;
  const monday = weekOf(view.today)[0];
  const weeks = Array.from({ length: 6 }, (_, i) => {
    const start = addDays(monday, -7 * (5 - i));
    const end = addDays(start, 6);
    const inWeek = view.state.sessions.filter((s) => s.date >= start && s.date <= end);
    return { start, load: inWeek.reduce((sum, s) => sum + (sessionLoad(s) ?? 0), 0), count: inWeek.length };
  });
  const max = Math.max(...weeks.map((w) => w.load));
  if (max === 0) return <EmptyState title="No finished sessions yet">Rate the effort and time at the end of a session. Six weeks of load appear here, so a sudden jump is easy to see.</EmptyState>;
  return (
    <table className="w-full max-w-2xl">
      <thead><tr className="text-left text-sm text-ink-soft"><th className="pb-2 font-normal">Week of</th><th className="pb-2 font-normal">Load</th></tr></thead>
      <tbody>{weeks.map((w) => <tr key={w.start}><th scope="row" className="w-24 py-1.5 text-left text-sm font-normal">{shortDate(w.start)}</th><td><div className="flex items-center gap-3"><div className="h-2.5 rounded-r-[4px] bg-leaf" style={{ width: `${(w.load / max) * 70}%` }} /><span className="type-data text-sm">{w.load || "None"}{w.count > 0 && `, ${w.count} session${w.count === 1 ? "" : "s"}`}</span></div></td></tr>)}</tbody>
    </table>
  );
}
