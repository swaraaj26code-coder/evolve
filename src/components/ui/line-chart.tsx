import { shortDate } from "@/domain/time";

export interface Point { date: string; value: number }

/** One quiet line for one measure. The same values are listed in a table for screen readers. */
export function LineChart({ points, unit, label, digits = 0 }: { points: Point[]; unit: string; label: string; digits?: number }) {
  if (points.length < 2) return null;
  const W = 640, H = 170, L = 8, R = 70, T = 14, B = 26;
  const values = points.map((p) => p.value);
  const pad = Math.max((Math.max(...values) - Math.min(...values)) * 0.15, 1);
  const lo = Math.min(...values) - pad, hi = Math.max(...values) + pad;
  const t = points.map((p) => new Date(p.date).getTime());
  const x = (i: number) => L + ((t[i] - t[0]) / Math.max(t[t.length - 1] - t[0], 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const last = points.length - 1;
  return (
    <figure className="max-w-2xl">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" aria-hidden="true">
        <path d={`M${L} ${H - B}H${W - R}`} stroke="var(--color-line-strong)" />
        <path d={points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join("")} fill="none" stroke="var(--color-leaf)" strokeWidth="2" strokeLinejoin="round" />
        {points.map((p, i) => <circle key={p.date + i} cx={x(i)} cy={y(p.value)} r="4" fill="var(--color-leaf)" stroke="var(--color-ivory)" strokeWidth="2"><title>{`${shortDate(p.date)}: ${p.value.toFixed(digits)} ${unit}`}</title></circle>)}
        <text x={x(last) + 10} y={y(points[last].value) + 5} fontSize="16" fontWeight="600" fill="var(--color-ink)">{points[last].value.toFixed(digits)} {unit}</text>
        <text x={L} y={H - 6} fontSize="14" fill="var(--color-ink-soft)">{shortDate(points[0].date)}</text>
        <text x={x(last)} y={H - 6} fontSize="14" textAnchor="end" fill="var(--color-ink-soft)">{shortDate(points[last].date)}</text>
      </svg>
      <div className="sr-only"><table><caption>{label}</caption><tbody>{points.map((p, i) => <tr key={i}><th scope="row">{shortDate(p.date)}</th><td>{p.value.toFixed(digits)} {unit}</td></tr>)}</tbody></table></div>
    </figure>
  );
}
