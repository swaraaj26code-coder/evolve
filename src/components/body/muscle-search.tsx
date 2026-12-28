"use client";

import { useId, useMemo, useState } from "react";
import { cx } from "@/components/ui/cx";
import { MUSCLES } from "@/data/muscles";
import type { MuscleId } from "@/models/training";

const INDEX = MUSCLES.flatMap((m) => [{ text: m.name, id: m.id, group: null as string | null }, ...m.parts.map((p) => ({ text: p.name, id: m.id, group: m.name }))]);

/** Finds a group by its everyday name or by the name of any muscle in it. */
export function MuscleSearch({ onPick }: { onPick: (m: MuscleId) => void }) {
  const [query, setQuery] = useState(""), [active, setActive] = useState(0), [open, setOpen] = useState(false), id = useId();
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hits = useMemo(() => (words.length ? INDEX.filter((x) => words.every((w) => `${x.text} ${x.group ?? ""}`.toLowerCase().includes(w))).slice(0, 7) : []), [words]);
  const show = open && words.length > 0;
  const pick = (m: MuscleId) => { onPick(m); setQuery(""); setOpen(false); };
  return (
    <div className="relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <input type="search" role="combobox" aria-label="Search muscles" aria-expanded={show} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={show && hits[active] ? `${id}-${active}` : undefined} placeholder="Search a muscle"
        value={query} className="min-h-11 w-full rounded-md border border-control bg-paper px-3"
        onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setActive((n) => (n + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % Math.max(hits.length, 1)); }
          else if (e.key === "Enter" && hits[active]) { e.preventDefault(); pick(hits[active].id); }
          else if (e.key === "Escape") setOpen(false);
        }} />
      <ul id={`${id}-list`} role="listbox" aria-label="Muscles found" hidden={!show} className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-line-strong bg-paper">
        {hits.map((h, i) => (
          <li key={`${h.id}-${h.text}`} id={`${id}-${i}`} role="option" aria-selected={i === active} onMouseDown={(e) => { e.preventDefault(); pick(h.id); }} className={cx("cursor-pointer px-3 py-2.5", i === active && "bg-mint")}>
            {h.text}{h.group && <span className="text-sm text-ink-soft">, in {h.group.toLowerCase()}</span>}
          </li>
        ))}
        {hits.length === 0 && <li className="px-3 py-2.5 text-ink-soft">No muscle by that name.</li>}
      </ul>
    </div>
  );
}
