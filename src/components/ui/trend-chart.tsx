"use client";

import dynamic from "next/dynamic";
import type { TrendProps } from "./trend-plot";

/** The chart library loads only on pages that have something to plot. */
const Plot = dynamic(() => import("./trend-plot"), { ssr: false, loading: () => <div className="skeleton h-56" aria-hidden="true" /> });

export function TrendChart(props: TrendProps) {
  const { points, series, label, axis } = props;
  return (
    <figure className="max-w-3xl">
      {series.length > 1 && <figcaption className="mb-2 flex flex-wrap gap-x-5 text-sm">{series.map((s) => <span key={s.key} className="flex items-center gap-2"><span className={s.kind === "bar" ? "size-3 rounded-[2px]" : "h-0.5 w-5"} style={{ background: s.color }} aria-hidden="true" />{s.name}{s.unit && `, ${s.unit}`}</span>)}</figcaption>}
      <div aria-hidden="true" className="h-56"><Plot {...props} /></div>
      <div className="sr-only"><table><caption>{label}</caption><thead><tr><th>{axis ?? "Date"}</th>{series.map((s) => <th key={s.key}>{s.name}</th>)}</tr></thead><tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.x}</th>{series.map((s) => <td key={s.key}>{p[s.key] ?? "no record"} {p[s.key] != null && s.unit}</td>)}</tr>)}</tbody></table></div>
    </figure>
  );
}
