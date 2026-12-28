import { Cite } from "@/components/evidence/cite";
import { BLOOD_TESTS, SEEK_CARE } from "@/research";

export function BloodTests() {
  return <ul className="grid gap-x-14 md:grid-cols-2">{BLOOD_TESTS.map((t) => <li key={t.test} className="border-t border-line py-4"><h3 className="type-subheading">{t.test}</h3><p className="mt-1 text-sm"><span className="font-medium">Worth it if:</span> {t.justifiedWhen}</p><p className="mt-1 text-sm text-ink-soft"><span className="font-medium">Skip if:</span> {t.notNeededWhen}</p><p className="mt-1 text-sm text-ink-soft"><span className="font-medium">Cannot tell you:</span> {t.whatItCannotTell}</p><p className="mt-1.5 text-sm"><Cite refs={t.refs} /></p></li>)}</ul>;
}

const WHEN: Record<string, string> = { emergency: "Call 112 or go to a hospital now", "same-day": "See a doctor today", "book a visit": "Book a doctor's visit" };

export function SeekCareList() {
  return <div className="grid gap-x-14 gap-y-8 md:grid-cols-2">{Object.entries(WHEN).map(([k, title]) => <section key={k}><h3 className="type-subheading">{title}</h3><ul className="mt-2 border-t border-line">{SEEK_CARE.filter((s) => s.action === k).map((s) => <li key={s.sign} className="border-b border-line py-2.5">{s.sign}<p className="text-sm text-ink-soft">{s.why}</p></li>)}</ul></section>)}</div>;
}
