"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, type RefObject } from "react";
import { Vector3 } from "three";

export interface Callout {
  key: string;
  text: string;
  /** Candidate points: usually the same place on the left and right. The clearer one is used. */
  spots: { at: [number, number, number]; facing: [number, number, number] }[];
}

const ROW = 30, EDGE = 6;

/**
 * Atlas labels in two columns with leader lines. It writes positions straight to the page elements
 * (made by CalloutLayer), so turning the figure does not re-render React.
 */
export function Callouts({ items, layer, perSide }: { items: Callout[]; layer: RefObject<HTMLDivElement | null>; perSide: number }) {
  const { camera, size, invalidate } = useThree();
  const points = useMemo(() => items.map((c) => ({ key: c.key, spots: c.spots.map((s) => ({ at: new Vector3(...s.at), facing: new Vector3(...s.facing).normalize() })) })), [items]);
  useEffect(() => invalidate(), [points, invalidate]);

  useFrame(() => {
    const root = layer.current;
    if (!root) return;
    const toCamera = new Vector3(), screen = new Vector3(), columns: Record<"left" | "right", { key: string; x: number; y: number }[]> = { left: [], right: [] };
    for (const { key, spots } of points) {
      const seen = spots.flatMap(({ at, facing }) => {
        const turned = facing.dot(toCamera.copy(camera.position).sub(at).normalize());
        screen.copy(at).project(camera);
        const x = ((screen.x + 1) / 2) * size.width, y = ((1 - screen.y) / 2) * size.height;
        return turned > 0.18 && y > 8 && y < size.height - 8 && x > 0 && x < size.width ? [{ key, x, y, turned, side: x < size.width / 2 ? ("left" as const) : ("right" as const) }] : [];
      });
      // Fill the emptier column when a muscle can be shown on either side.
      const pick = seen.sort((a, b) => columns[a.side].length - columns[b.side].length || b.turned - a.turned)[0];
      if (pick && columns[pick.side].length < perSide) columns[pick.side].push(pick);
    }
    const placed = new Map<string, { side: "left" | "right"; top: number; x: number; y: number }>();
    for (const side of ["left", "right"] as const) {
      const list = columns[side].sort((a, b) => a.y - b.y);
      let floor = EDGE + ROW / 2;
      const tops = list.map((p) => (floor = Math.max(p.y, floor) + ROW) - ROW);
      // If the column ran off the bottom, push it back up.
      let ceiling = size.height - EDGE - ROW / 2;
      for (let i = tops.length - 1; i >= 0; i--) { tops[i] = Math.min(tops[i], ceiling); ceiling = tops[i] - ROW; }
      list.forEach((p, i) => placed.set(p.key, { side, top: tops[i], x: p.x, y: p.y }));
    }
    for (const el of root.querySelectorAll<HTMLElement>("[data-callout]")) {
      const p = placed.get(el.dataset.callout!), line = root.querySelector<SVGPathElement>(`[data-line="${CSS.escape(el.dataset.callout!)}"]`);
      el.style.visibility = p ? "visible" : "hidden";
      line?.setAttribute("visibility", p ? "visible" : "hidden");
      if (!p) continue;
      el.style.top = `${p.top - ROW / 2}px`;
      el.style.left = p.side === "left" ? "0" : "auto";
      el.style.right = p.side === "right" ? "0" : "auto";
      const start = p.side === "left" ? el.offsetWidth + 3 : size.width - el.offsetWidth - 3, bend = p.side === "left" ? Math.min(start + 14, p.x) : Math.max(start - 14, p.x);
      line?.setAttribute("d", `M${start.toFixed(1)} ${p.top.toFixed(1)}H${bend.toFixed(1)}L${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
    }
  });
  return null;
}

export function CalloutLayer({ items, layer, onPick }: { items: Callout[]; layer: RefObject<HTMLDivElement | null>; onPick?: (key: string) => void }) {
  return (
    <div ref={layer} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 size-full">
        {items.map((c) => <path key={c.key} data-line={c.key} fill="none" stroke="var(--color-ink)" strokeOpacity="0.45" strokeWidth="1" visibility="hidden" markerEnd="url(#callout-dot)" />)}
        <defs><marker id="callout-dot" markerWidth="5" markerHeight="5" refX="2.5" refY="2.5"><circle cx="2.5" cy="2.5" r="1.8" fill="var(--color-ink)" /></marker></defs>
      </svg>
      {items.map((c) => (
        <button key={c.key} type="button" tabIndex={-1} data-callout={c.key} style={{ visibility: "hidden" }} disabled={!onPick} onClick={() => onPick?.(c.key)}
          className="absolute max-w-[42%] truncate rounded-sm bg-ivory/85 px-1.5 text-left text-xs leading-[1.6rem] text-ink enabled:pointer-events-auto enabled:hover:text-forest enabled:hover:underline sm:text-sm">
          {c.text}
        </button>
      ))}
    </div>
  );
}
