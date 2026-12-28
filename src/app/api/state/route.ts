import { z } from "zod";
import { userFrom } from "@/server/auth";
import { problem, readJson, reply, withDb } from "@/server/http";
import { stateSchema } from "@/store/schema";

const LIMIT = 4 * 1024 * 1024;
const change = z.object({ revision: z.int().min(0), state: stateSchema });

/** The signed-in person's own entries. The user id only ever comes from the session. */
export const GET = (request: Request) =>
  withDb(request, async (db) => {
    const user = await userFrom(db, request);
    if (!user) return problem(401, "Sign in first.");
    const { rows } = await db.query<{ revision: number; data: unknown }>("select revision, data from states where user_id = $1", [user.id]);
    return reply({ revision: rows[0]?.revision ?? 0, state: rows[0]?.data ?? null });
  });

/** Saves a new version, but only on top of the version the browser last saw. */
export const PUT = (request: Request) =>
  withDb(request, async (db) => {
    const user = await userFrom(db, request);
    if (!user) return problem(401, "Sign in first.");
    const parsed = change.safeParse(await readJson(request, LIMIT));
    if (!parsed.success) return problem(400, "Those entries are not in a form Evolve can store.");
    const { revision, state } = parsed.data;
    if (state.sample) return problem(400, "Example entries are never saved to an account.");
    const { rows } = revision === 0
      ? await db.query<{ revision: number }>("insert into states (user_id, data) values ($1, $2) on conflict (user_id) do nothing returning revision", [user.id, JSON.stringify(state)])
      : await db.query<{ revision: number }>("update states set data = $2, revision = revision + 1, updated_at = now() where user_id = $1 and revision = $3 returning revision", [user.id, JSON.stringify(state), revision]);
    if (!rows[0]) return problem(409, "Your account has newer entries from another device.");
    return reply({ revision: rows[0].revision });
  });
