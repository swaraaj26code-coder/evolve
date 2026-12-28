import { BODY_OUTLINE, BODY_REGIONS, BODY_STILL, BODY_VIEWBOX, type BodySide } from "@/data/body-map";

/** Drawn on the server. The selected muscle is set by the wrapper; the list beside it is the accessible control. */
export function BodyMap({ side }: { side: BodySide }) {
  return (
    <svg viewBox={BODY_VIEWBOX[side]} className="body-map h-auto w-full" aria-hidden="true">
      <path d={BODY_OUTLINE[side]} fill="var(--color-shade)" stroke="var(--color-line-strong)" strokeWidth="3" />
      {BODY_STILL[side].map((s) => s.paths.map((d, i) => <path key={`${s.part}${i}`} d={d} fill={s.part === "hair" ? "var(--color-line-strong)" : "var(--color-shade)"} />))}
      {Object.entries(BODY_REGIONS[side]).map(([region, paths]) => (
        <g key={region} data-region={region} className="cursor-pointer fill-sage-soft stroke-ivory transition-colors hover:fill-mint-deep" strokeWidth="2">
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      ))}
    </svg>
  );
}
