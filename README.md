# Evolve

A personal human-performance laboratory. Body, training and food work as one system: finish a session and the body map changes, build a meal and today's intake changes. Every number says how sure it is, and every recommendation links to its source.

Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Three.js with React Three Fiber, Recharts, Postgres.

## Run it

Needs Node.js 20.9 or later.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # types, lint, tests and production build
```

It works at once, without a database. Entries then stay in the browser.

## Put it on Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new). The defaults are right.
2. For accounts, add a Postgres database (Vercel Storage, Neon, Supabase or any other) and set `DATABASE_URL`. See `.env.example`. Tables are created on first use.

Without `DATABASE_URL` the site still works, and the account section on Profile says accounts are off.

## Where things are

| Folder | Holds |
| --- | --- |
| `src/app` | Pages, the account API (`api/`) and design tokens (`globals.css`) |
| `src/components` | Interface, grouped by page |
| `src/three` | 3D: stage, procedural materials and colour grade, rig, motions, equipment, food |
| `src/domain` | Calculations: energy, menu, meal builder, training, coverage, progress. No React |
| `src/data` | Foods, meals, exercises, muscles, phases, health metrics, process animations |
| `src/research` | References, claims, food interactions, supplements. Kept apart from the pages that quote them |
| `src/store` | Saved state, its schema and account sync |
| `src/server` | Database, sessions and request checks |
| `scripts` | Builds `public/models/anatomy.glb` from BodyParts3D |
| `tests` | Checks on calculations, citations, records, motions, and the account API |

## How data moves

Pages read one saved state in the browser (`src/store`). When someone signs in, that state is copied to their row in Postgres, checked against `src/store/schema.ts` on the way in. Two devices that disagree are never merged silently: the person picks which copy to keep.

- Passwords are hashed with scrypt. Sessions are random tokens in an HttpOnly cookie, stored only as hashes.
- Every request reads or writes only the signed-in person's row. Health data is never put in a URL or a log.
- Deleting the account erases the sign-in, sessions and entries at once.

## 3D

- One canvas per page, loaded only where it is used. The dashboard downloads no 3D code.
- Scenes draw only when something changes. Phones get no shadows and a lower pixel ratio.
- Food, plates, equipment, gut and muscle scenes and all surface textures are made in code. The body is made from an open medical atlas; see `THIRD_PARTY_NOTICES.md`.
- Without WebGL, every scene falls back to a flat picture or text.

## Limits

- **Not medical advice.** Neither the programme nor the exercise demonstrations were reviewed by a clinician or coach.
- **Reference body.** The figure is a medical atlas, not the person using the app. Two muscles are modelled by hand, and three deep ones are missing.
- **Cooking.** Food tables describe raw food. Cooked weights are converted with kitchen estimates, and only vitamin C gets a cooking-loss range.
- **No password reset by email.** Add a mail service before opening sign-up to others.
- **Prices** in `src/data/prices.ts` go stale. Each has a source and date.
