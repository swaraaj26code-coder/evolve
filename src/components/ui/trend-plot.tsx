"use client";

import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export interface Series { key: string; name: string; color: string; unit?: string; kind?: "line" | "bar"; dashed?: boolean }
export type TrendPoint = { x: string } & Record<string, number | string | null>;
export interface TrendProps { points: TrendPoint[]; series: Series[]; label: string; axis?: string; from?: number | "auto" }

const TICK = { fill: "var(--color-ink-soft)", fontSize: 13 };

export default function TrendPlot({ points, series, from = "auto" }: TrendProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} accessibilityLayer={false}>
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis dataKey="x" tick={TICK} tickLine={false} axisLine={{ stroke: "var(--color-line-strong)" }} minTickGap={24} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} width={52} domain={[from, "auto"]} allowDecimals={false} />
        <Tooltip isAnimationActive={false} cursor={{ stroke: "var(--color-line-strong)", fill: "var(--color-shade)", fillOpacity: 0.6 }} contentStyle={{ background: "var(--color-paper)", border: "1px solid var(--color-line-strong)", borderRadius: 6, fontSize: 14, color: "var(--color-ink)" }}
          formatter={(value, name) => [`${typeof value === "number" ? Math.round(value * 10) / 10 : value} ${series.find((s) => s.name === name)?.unit ?? ""}`, name]} />
        {series.map((s) => s.kind === "bar"
          ? <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} />
          : <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} strokeDasharray={s.dashed ? "5 4" : undefined} dot={{ r: 3.5, fill: s.color, strokeWidth: 0 }} activeDot={{ r: 5 }} connectNulls isAnimationActive={false} />)}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
