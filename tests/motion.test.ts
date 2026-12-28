import assert from "node:assert/strict";
import { test } from "node:test";
import { EXERCISES } from "@/data/exercises";
import { MOTIONS } from "@/three/motions";
import { at, duration } from "@/three/playback";
import { solve } from "@/three/pose";

/** Upper ends of commonly taught joint ranges, in degrees. Ankle: about 50 pointing down, 40 loaded with a bent knee. */
const LIMIT = { hip: 130, hipExtension: 25, knee: 145, elbow: 150, shoulder: 182, forearm: 175, lumbar: 12 } as const;

test("every exercise has a movement, and nothing else does", () => {
  assert.deepEqual(Object.keys(MOTIONS).sort(), EXERCISES.map((e) => e.slug).sort());
});

for (const [slug, motion] of Object.entries(MOTIONS)) {
  test(`${slug} stays within normal joint ranges and reaches its contact points`, () => {
    const total = duration(motion), problems = new Set<string>();
    for (let i = 0; i <= 60; i++) {
      const s = solve(at(motion, (i / 60) * total * 0.9999).pose);
      if (s.miss > 0.008) problems.add(`reach ${(s.miss * 100).toFixed(1)} cm`);
      for (const side of ["L", "R"] as const) {
        const a = s.angles[side];
        for (const key of Object.keys(LIMIT) as (keyof typeof LIMIT)[]) if (a[key] > LIMIT[key]) problems.add(`${side} ${key} ${a[key].toFixed(0)}`);
        if (a.ankle < -52 || a.ankle > 42) problems.add(`${side} ankle ${a.ankle.toFixed(0)}`);
        for (const joint of ["upperarm", "forearm", "hand", "thigh", "shin", "foot"]) if (s.joints[`${joint}${side}`].y < 0.02) problems.add(`${side} ${joint} below the floor`);
      }
    }
    assert.deepEqual([...problems], []);
  });
}
