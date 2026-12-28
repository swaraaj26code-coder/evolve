"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/ui/states";

export interface Entry { id: string; label: string; title: string; journal: string; type: string; topic: string; confidence: string; access: string }

const TOPICS = ["all", "training", "nutrition", "food", "supplements", "recovery", "health"];
const field = "min-h-11 w-full rounded-md border border-control bg-paper px-3";

export function Library({ entries }: { entries: Entry[] }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");
  const q = query.trim().toLowerCase();
  const shown = entries.filter((e) => (topic === "all" || e.topic === topic) && (!q || `${e.label} ${e.title} ${e.journal} ${e.type}`.toLowerCase().includes(q)));
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <label className="font-medium">Search<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Author, title or journal" className={`mt-1.5 font-normal ${field}`} /></label>
        <label className="font-medium">Topic<select value={topic} onChange={(e) => setTopic(e.target.value)} className={`mt-1.5 font-normal capitalize ${field}`}>{TOPICS.map((t) => <option key={t} value={t}>{t === "all" ? "All topics" : t[0].toUpperCase() + t.slice(1)}</option>)}</select></label>
      </div>
      <p role="status" className="mt-4 text-sm text-ink-soft">{shown.length} of {entries.length} sources</p>
      {shown.length === 0 ? <div className="mt-4"><EmptyState title="No source matches">Try one word, such as sleep or protein.</EmptyState></div> : (
        <ul className="mt-3 border-t border-line">
          {shown.map((e) => (
            <li key={e.id} className="grid gap-x-8 gap-y-1 border-b border-line py-3.5 md:grid-cols-[minmax(0,1fr)_15rem]">
              <div><Link prefetch={false} className="link font-medium" href={`/research/${e.id}`}>{e.label}</Link><p className="text-sm">{e.title}</p></div>
              <p className="text-sm text-ink-soft">{e.type}, {e.confidence} confidence. {e.access}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
