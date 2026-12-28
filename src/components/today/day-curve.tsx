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
  /** Room above the highest point, for labels. */
  headroom: number;
  labels: boolean;
}

const WIDE: Frame = { width: 1000, perDegree: 1.62, headroom: 40, labels: true };
const NARROW: Frame = { width: 360, perDegree: 1.02, headroom: 14, labels: false };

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
 * The list beside it holds the same information as text, so the drawing is hidden from screen readers.
 */
export function DayCurve(props: Props) {
  return (
    <figure>
      <Curve {...props} frame={WIDE} className="hidden w-full sm:block" />
      <Curve {...props} frame={NARROW} className="w-full sm:hidden" />
      <figcaption className="mt-3 max-w-[44rem] text-sm text-ink-faint">
        The line is the sun&rsquo;s height over {CITY_BY_ID[props.city].name} today, and the terracotta dot is now. Green dots are meals, the dark band is training, the pale band is sleep.
      </figcaption>
    </figure>
  );
}

function Curve({ city, date, now, events, wake, bed, frame, className }: Props & { frame: Frame; className: string }) {
  const place = CITY_BY_ID[city];
  const { rise, set, top, bottom } = sunDay(place, date);
  const horizon = top * frame.perDegree + frame.headroom;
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
  const trainMiddle = train ? train.start + (train.minutes ?? 30) / 2 : 0;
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
        <circle key={meal.id} cx={x(meal.start)} cy={y(meal.start)} r={frame.labels ? 7 : 5.5} fill="var(--color-forest)" stroke="var(--color-ivory)" strokeWidth="2.5" />
      ))}

      <g className={frame.labels ? "fill-ink-soft text-[14px]" : "fill-ink-soft text-[12px]"}>
        <text x={x(rise) + 8} y={horizon + (frame.labels ? 19 : 15)}>
          Sunrise {toClock(rise)}
        </text>
        <text x={x(set) - 8} y={horizon + (frame.labels ? 19 : 15)} textAnchor="end">
          Sunset {toClock(set)}
        </text>
      </g>

      {frame.labels && (
        <g className="fill-ink text-[15px]">
          {meals.map((meal) => {
            const name = `${label(meal.id)} ${toClock(meal.start)}`;
            const grams = `${meal.proteinG} g protein`;
            const cx = x(meal.start);
            const cy = y(meal.start);
            // Morning labels stack to the left of the rising curve, evening ones sit right of the falling one.
            if (meal.start < 10.5 * 60) {
              return (
                <text key={meal.id} x={cx - 14} y={cy - 22} textAnchor="end">
                  {name}
                  <tspan x={cx - 14} dy="18" className="fill-ink-soft">
                    {grams}
                  </tspan>
                </text>
              );
            }
            const evening = meal.start >= 15.5 * 60;
            return (
              <text key={meal.id} x={evening ? cx + 16 : cx} y={evening ? cy + 1 : cy - 18} textAnchor={evening ? "start" : "middle"}>
                {name}
                <tspan className="fill-ink-soft">, {grams}</tspan>
              </text>
            );
          })}
          {train && (
            <text x={x(trainMiddle) + 30} y={y(trainMiddle) + 2}>
              {train.kind === "train" ? "Train" : "Move"} {toClock(train.start)}
              <tspan className="fill-ink-soft">, {train.minutes} min</tspan>
            </text>
          )}
          <text x={x(bedStart) - 16} y={y(bedStart) + 14} textAnchor="end">
            In bed {toClock(bed)}
          </text>
        </g>
      )}

      <circle cx={x(at)} cy={y(at)} r={frame.labels ? 8 : 6.5} fill="var(--color-terracotta)" stroke="var(--color-ivory)" strokeWidth="3" />
    </svg>
  );
}

function label(id: string): string {
  return id.charAt(0).toUpperCase() + id.slice(1);
}
