"use client";

import { useState } from "react";
import { StatusMark } from "@/components/evidence/status-mark";
import { Button } from "@/components/ui/button";
import { CheckField, NumberField, SelectField } from "@/components/ui/field";
import { EmptyState, Loading } from "@/components/ui/states";
import { cx } from "@/components/ui/cx";
import { TrendChart } from "@/components/ui/trend-chart";
import { METRIC_BY_ID, METRICS, type Metric, type MetricGroup, type MetricId } from "@/data/metrics";
import { bmi } from "@/domain/energy";
import { averagePressure } from "@/domain/health";
import { addDays, shortDate } from "@/domain/time";
import type { EvolveState, Provenance } from "@/models/log";
import { addMeasurement, removeMeasurement } from "@/store/actions";
import { usePlan, type PlanView } from "@/store/use-plan";

const GROUP: Record<MetricGroup, string> = { body: "Body", fitness: "Fitness", daily: "Daily", lab: "Lab report" };
const SOURCE: Record<Provenance, string> = { self: "Reported by you", device: "Measured by a device", lab: "Laboratory", clinician: "Measured by a clinician" };
const SOURCES: Record<MetricGroup, Provenance[]> = { body: ["self", "device", "clinician"], fitness: ["self", "device", "lab", "clinician"], daily: ["self", "device"], lab: ["lab"] };
const ALL = METRICS as readonly Metric[];
const digits = (m: Metric) => (m.step < 0.1 ? 2 : m.step < 1 ? 1 : 0);

interface Row { label: string; value: string; date: string; source: string; method: string; checked: string; href?: string }

/** The newest value of everything recorded, in one shape, wherever it was entered. */
function latest(state: EvolveState, gentle: boolean): Row[] {
  const rows: Row[] = [], days = Object.entries(state.days).sort(([a], [b]) => b.localeCompare(a));
  const plain = { source: SOURCE.self, method: "Not recorded", checked: "Not checked" };
  const pressure = state.bloodPressure.toSorted((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0];
  if (pressure) rows.push({ label: "Blood pressure", value: `${pressure.systolic}/${pressure.diastolic} mmHg`, date: shortDate(pressure.date), ...plain, method: "Blood pressure monitor", href: "#blood-pressure" });
  const from = (label: string, key: "restingHr" | "weightKg" | "sleepHours" | "energy" | "soreness", unit: string, method: string, href?: string) => {
    const day = days.find(([, d]) => d[key] !== undefined);
    if (day) rows.push({ label, value: `${day[1][key]} ${unit}`, date: shortDate(day[0]), ...plain, method, href });
  };
  from("Resting heart rate", "restingHr", "bpm", "Morning check-in", "#heart-rate");
  if (!gentle) {
    if (state.answers.weightKg !== undefined && !days.some(([, d]) => d.weightKg !== undefined)) rows.push({ label: "Weight", value: `${state.answers.weightKg} kg`, date: "Baseline", ...plain, href: "#weight" });
    from("Weight", "weightKg", "kg", "Scale", "#weight");
    const waist = state.waist.at(-1);
    if (waist) rows.push({ label: "Waist", value: `${waist.cm} cm`, date: shortDate(waist.date), ...plain, method: "Tape measure", href: "#waist" });
  }
  from("Sleep", "sleepHours", "h", "Your own estimate");
  from("Energy", "energy", "of 5", "How it felt");
  from("Muscle soreness", "soreness", "of 5", "How it felt");
  for (const m of ALL) {
    if (gentle && m.group === "body") continue;
    const entry = state.measurements.filter((x) => x.metric === m.id).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (entry) rows.push({ label: m.label, value: `${entry.value} ${m.unit}`, date: shortDate(entry.date), source: SOURCE[entry.source], method: entry.method, checked: entry.verified ? "Checked by you" : "Not checked", href: `#history-${m.id}` });
  }
  return rows;
}

export function Measurements() {
  const view = usePlan();
  if (!view) return <Loading lines={8} />;
  const { state, gentle } = view, rows = latest(state, gentle), kept = ALL.filter((m) => !(gentle && m.group === "body"));
  const missing = kept.filter((m) => !state.measurements.some((x) => x.metric === m.id));
  return (
    <div className="space-y-12">
      {rows.length === 0 ? <EmptyState title="Nothing recorded yet">Anything you add below, or on the morning check-in, appears here with its date and where it came from.</EmptyState> : (
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Newest value of each measure">
          <table className="w-full text-left md:min-w-[44rem]">
            <thead className="text-sm text-ink-soft"><tr>{["Measure", "Newest value", "Date", "Source", "Method", "Checked"].map((h, i) => <th key={h} className={cx("pr-4 pb-2 font-normal", i > 1 && "hidden md:table-cell")}>{h}</th>)}</tr></thead>
            <tbody>{rows.map((r) => <tr key={r.label} className="border-t border-line"><th scope="row" className="py-2.5 pr-4 font-medium">{r.href ? <a className="link" href={r.href}>{r.label}</a> : r.label}<span className="block text-sm font-normal text-ink-soft md:hidden">{[r.date, r.source, r.method, r.checked].join(" · ")}</span></th><td className="nums pr-4 align-top pt-2.5 font-semibold md:align-middle md:pt-0">{r.value}</td><td className="nums hidden pr-4 text-sm md:table-cell">{r.date}</td><td className="hidden pr-4 text-sm md:table-cell">{r.source}</td><td className="hidden pr-4 text-sm md:table-cell">{r.method}</td><td className="hidden text-sm text-ink-soft md:table-cell">{r.checked}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <Calculated view={view} />
      <AddMeasurement view={view} metrics={kept} />
      <History state={state} metrics={kept} />
      {missing.length > 0 && <div><h3 className="type-subheading"><StatusMark status="missing" className="mr-2" />Not recorded</h3><p className="mt-1 max-w-[46rem] text-ink-soft">{missing.map((m) => m.label).join(", ")}. None of these is required.</p></div>}
    </div>
  );
}

function Calculated({ view }: { view: PlanView }) {
  const { state, profile, today } = view, rows: [string, string, string][] = [];
  const pressure = averagePressure(state.bloodPressure.filter((r) => r.date >= addDays(today, -6)));
  if (pressure) rows.push(["Average blood pressure", `${pressure.systolic}/${pressure.diastolic} mmHg`, "Mean of your readings from the last 7 days"]);
  if (!view.gentle && profile.weightKg.origin === "given" && profile.heightCm.origin === "given") rows.push(["Body mass index", bmi(profile.weightKg.value, profile.heightCm.value).toFixed(1), "Your weight divided by your height squared. It cannot tell muscle from fat"]);
  if (!view.gentle && profile.age.origin === "given" && profile.weightKg.origin === "given" && profile.heightCm.origin === "given") rows.push(["Energy at rest", `${Math.round(view.plan.energy.resting.mid).toLocaleString("en-IN")} kcal a day`, "Mifflin-St Jeor equation. It can miss by a tenth or more"]);
  if (!rows.length) return null;
  return (
    <div>
      <h3 className="type-subheading"><StatusMark status="estimated" className="mr-2" />Calculated, not measured</h3>
      <dl className="mt-3 max-w-3xl border-t border-line">{rows.map(([k, v, how]) => <div key={k} className="grid gap-x-4 border-b border-line py-2.5 sm:grid-cols-[13rem_9rem_1fr]"><dt>{k}</dt><dd className="nums font-semibold">{v}</dd><dd className="text-sm text-ink-soft">{how}</dd></div>)}</dl>
    </div>
  );
}

function AddMeasurement({ view, metrics }: { view: PlanView; metrics: readonly Metric[] }) {
  const [id, setId] = useState(metrics[0].id), metric = METRIC_BY_ID[id as MetricId], sources = SOURCES[metric.group];
  const [value, setValue] = useState<number>(), [date, setDate] = useState(view.today), [source, setSource] = useState<Provenance>(sources[0]), [method, setMethod] = useState(metric.methods[0]), [checked, setChecked] = useState(false), [said, setSaid] = useState("");
  const wrong = value !== undefined && (value < metric.min || value > metric.max) ? `Check this: enter a number from ${metric.min} to ${metric.max} ${metric.unit}.` : null;
  const late = !date || date > view.today ? "Pick today or an earlier day." : null;
  const choose = (next: string) => { const m = METRIC_BY_ID[next as MetricId]; setId(next); setValue(undefined); setSource(SOURCES[m.group][0]); setMethod(m.methods[0]); setChecked(false); setSaid(""); };
  return (
    <form className="max-w-3xl border-t border-line pt-6" noValidate onSubmit={(e) => {
      e.preventDefault();
      if (value === undefined || wrong || late) return;
      addMeasurement({ metric: id as MetricId, value, date, source, method, verified: checked });
      setSaid(`Saved ${metric.label}, ${value} ${metric.unit}.`); setValue(undefined); setChecked(false);
    }}>
      <h3 className="type-subheading">Add a measurement</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <SelectField id="metric" label="Measure" value={id} onChange={(e) => choose(e.target.value)}>{(Object.keys(GROUP) as MetricGroup[]).map((g) => metrics.some((m) => m.group === g) && <optgroup key={g} label={GROUP[g]}>{metrics.filter((m) => m.group === g).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</optgroup>)}</SelectField>
        <NumberField id="metric-value" label="Value" unit={metric.unit} step={metric.step} value={value} onValue={(v) => { setValue(v); setSaid(""); }} error={wrong} className={metric.unit.length > 6 ? "pr-24" : "pr-16"} />
        <div><label htmlFor="metric-date" className="block font-medium">Date</label><input id="metric-date" type="date" max={view.today} value={date} onChange={(e) => setDate(e.target.value)} aria-invalid={late ? true : undefined} className="nums mt-1.5 min-h-11 w-full rounded-md border border-control bg-paper px-3" />{late && <p role="alert" className="mt-1.5 text-sm font-medium text-terracotta">{late}</p>}</div>
        <SelectField id="metric-source" label="Source" value={source} onChange={(e) => setSource(e.target.value as Provenance)}>{sources.map((s) => <option key={s} value={s}>{SOURCE[s]}</option>)}</SelectField>
        <SelectField id="metric-method" label="Method" value={method} onChange={(e) => setMethod(e.target.value)}>{metric.methods.map((m) => <option key={m}>{m}</option>)}</SelectField>
      </div>
      <p className="mt-3 text-sm text-ink-soft">{metric.note}{metric.group === "lab" && " Compare it with the range printed on your own report, and ask your doctor what it means for you."}</p>
      <CheckField id="metric-checked" label="I checked this against the report or a second reading" checked={checked} onChecked={setChecked} />
      <div className="mt-2 flex flex-wrap items-center gap-4"><Button type="submit" disabled={value === undefined || !!wrong || !!late}>Save measurement</Button><span role="status" className="text-sm font-medium">{said}</span></div>
    </form>
  );
}

function History({ state, metrics }: { state: EvolveState; metrics: readonly Metric[] }) {
  return metrics.map((m) => {
    const list = state.measurements.filter((x) => x.metric === m.id).sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) return null;
    // A line is drawn only through readings taken the same way; others stay in the list.
    const method = list.at(-1)!.method, same = list.filter((x) => x.method === method);
    return (
      <section key={m.id} id={`history-${m.id}`} className="scroll-mt-24">
        <h3 className="type-subheading">{m.label}</h3>
        {same.length > 1 && <div className="mt-3"><TrendChart label={`${m.label}, ${method}`} points={same.map((x) => ({ x: shortDate(x.date), v: x.value }))} series={[{ key: "v", name: `${m.label}, ${method.toLowerCase()}`, unit: m.unit, color: "var(--color-forest)" }]} /></div>}
        <ul className="mt-3 max-w-3xl border-t border-line">{list.toReversed().map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line"><span><span className="nums font-medium">{x.value.toFixed(digits(m))} {m.unit}</span> <span className="text-sm text-ink-soft">{shortDate(x.date)}, {SOURCE[x.source].toLowerCase()}, {x.method.toLowerCase()}, {x.verified ? "checked by you" : "not checked"}</span></span><Button look="quiet" aria-label={`Remove ${m.label} from ${shortDate(x.date)}`} onClick={() => removeMeasurement(x.id)}>Remove</Button></li>)}</ul>
      </section>
    );
  });
}
