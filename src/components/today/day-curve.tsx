import { CITY_BY_ID } from "@/data/cities";
import type { DayEvent } from "@/domain/schedule";
import { sunDay, sunHeight } from "@/domain/sun";
import { toClock } from "@/domain/time";
import type { CityId } from "@/models/profile";

const START = 4 * 60;
const SPAN = 1440;

interface Frame {
  width: number;
  /** Vertical scale, in drawing units for each degree of sun height. */
  perDegree: number;
  dot: number;
}

const WIDE: Frame = { width: 1000, perDegree: 1.62, dot: 7 };
const NARROW: Frame = { width: 360, perDegree: 1.02, dot: 5.5 };

interface Props {
  city: CityId;
  date: string;
  now: number;
  events: DayEvent[];
  wake: number;
  bed: number;
}

/**
 * The day drawn on the sun's real path over the person's city.
 * The words sit under the drawing in equal columns, so no label can land on a line or on another label.
 * The drawing itself is hidden from screen readers.
 */
export function DayCurve(props: Props) {
  const { city, date, events, bed } = props;
  const { rise, set } = sunDay(CITY_BY_ID[city], date);
  const key = [
    ...events.flatMap((e) => {
      if (e.kind === "meal") return [{ at: e.start, name: label(e.id), detail: `${e.proteinG} g protein` }];
      return e.id === "train" ? [{ at: e.start, name: e.kind === "train" ? "Train" : "Move", detail: `${e.minutes} min` }] : [];
    }),
    { at: bed, name: "In bed", detail: "" },
  ].sort((a, b) => a.at - b.at);
  return (
    <figure>
      <Curve {...props} frame={WIDE} className="hidden w-full sm:block" />
      <Curve {...props} frame={NARROW} className="w-full sm:hidden" />
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 xl:grid-cols-6">
        {key.map((item) => (
          <li key={item.name} className="border-t border-line-strong pt-2 text-sm">
            <span className="block font-medium">
              {item.name} <span className="nums">{toClock(item.at)}</span>
            </span>
            {item.detail && <span className="block text-ink-soft">{item.detail}</span>}
          </li>
        ))}
      </ul>
      <figcaption className="mt-4 max-w-[44rem] text-sm text-ink-faint">
        The line is the sun&rsquo;s height over {CITY_BY_ID[city].name} today: up at {toClock(rise)}, down at {toClock(set)}. The terracotta dot is now. Green dots are meals, the dark band is training, the pale band is sleep.
      </figcaption>
    </figure>
  );
}

function Curve({ city, date, now, events, wake, bed, frame, className }: Props & { frame: Frame; className: string }) {
  const place = CITY_BY_ID[city];
  const { top, bottom } = sunDay(place, date);
  const horizon = top * frame.perDegree + 14;
  const height = Math.round(horizon - bottom * frame.perDegree + 12);

  const x = (t: number) => ((t - START) / SPAN) * frame.width;
  const y = (t: number) => horizon - sunHeight(place, date, ((t % 1440) + 1440) % 1440) * frame.perDegree;
  const path = (from: number, to: number) => {
    const points: string[] = [];
    for (let t = from; t < to; t += 12) points.push(`${x(t).toFixed(1)} ${y(t).toFixed(1)}`);
    points.push(`${x(to).toFixed(1)} ${y(to).toFixed(1)}`);
    return `M${points.join("L")}`;
  };

  const end = START + SPAN;
  const at = now < START ? now + 1440 : now;
  const meals = events.filter((e) => e.kind === "meal");
  const train = events.find((e) => e.id === "train");
  const bedStart = Math.min(bed, end);

  return (
    <svg viewBox={`0 0 ${frame.width} ${height}`} className={className} aria-hidden="true">
      <line x1="0" x2={frame.width} y1={horizon} y2={horizon} stroke="var(--color-line-strong)" />
      <path d={path(START, end)} fill="none" stroke="var(--color-sage)" strokeWidth="2" />
      <path d={path(START, at)} fill="none" stroke="var(--color-forest)" strokeWidth="2.25" />

      <path d={path(START, wake)} fill="none" stroke="var(--color-mint-deep)" strokeWidth="10" strokeLinecap="round" />
      <path d={path(bedStart, end)} fill="none" stroke="var(--color-mint-deep)" strokeWidth="10" strokeLinecap="round" />
      {train?.kind === "train" && (
        <path d={path(train.start, train.start + (train.minutes ?? 45))} fill="none" stroke="var(--color-forest)" strokeWidth="10" strokeLinecap="round" />
      )}

      {meals.map((meal) => (
        <circle key={meal.id} cx={x(meal.start)} cy={y(meal.start)} r={frame.dot} fill="var(--color-forest)" stroke="var(--color-ivory)" strokeWidth="2.5" />
      ))}

      <circle cx={x(at)} cy={y(at)} r={frame.dot + 1} fill="var(--color-terracotta)" stroke="var(--color-ivory)" strokeWidth="3" />
    </svg>
  );
}

function label(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
