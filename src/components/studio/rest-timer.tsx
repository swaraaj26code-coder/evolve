"use client";

import { useEffect, useState } from "react";

/** Counts down from a finish time, so it stays right when the phone sleeps. */
export function RestTimer({ until, label, onChange }: { until: number; label: string; onChange: (until: number | null) => void }) {
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  useEffect(() => {
    let rang = false;
    const tick = () => {
      const next = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(next);
      if (next === 0 && !rang) { rang = true; navigator.vibrate?.([180, 90, 180]); }
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [until]);
  const button = "min-h-11 rounded-sm px-3 text-sm font-medium underline-offset-4 hover:underline";
  return (
    <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-30 px-4 lg:bottom-6 lg:left-56">
      <div className="mx-auto flex max-w-md items-center gap-3 rounded-lg bg-forest py-1.5 pr-2 pl-4 text-ivory">
        <p className="min-w-0 grow truncate text-sm"><span className="type-data mr-2 text-xl font-semibold">{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Ready"}</span>{left > 0 ? label : "Start the next set"}</p>
        <p role="status" className="sr-only">{left === 0 ? "Rest is over. Start the next set." : ""}</p>
        <button type="button" className={`${button} whitespace-nowrap`} onClick={() => onChange(Math.max(until, Date.now()) + 30_000)}>+30 s</button>
        <button type="button" className={button} onClick={() => onChange(null)}>{left > 0 ? "Skip" : "Close"}</button>
      </div>
    </div>
  );
}
