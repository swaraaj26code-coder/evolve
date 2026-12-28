import { z } from "zod";
import { clearAttempts, clearCookie, hashPassword, startSession, tooMany, userFrom, verifyPassword } from "@/server/auth";
import { problem, readJson, reply, withDb } from "@/server/http";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const credentials = z.object({ mode: z.enum(["signup", "signin"]), email, password: z.string().min(1).max(200) });

/** Who is signed in. */
export const GET = (request: Request) =>
  withDb(request, async (db) => {
    const user = await userFrom(db, request);
    return reply({ email: user?.email ?? null });
  });

/** Creates an account or signs in. */
export const POST = (request: Request) =>
  withDb(request, async (db) => {
    const parsed = credentials.safeParse(await readJson(request, 4096));
    if (!parsed.success) return problem(400, "Enter an email address and a password.");
    const { mode, email, password } = parsed.data;
    if (mode === "signup" && password.length < 12) return problem(400, "Use a password of at least 12 characters.");
    if (await tooMany(db, request, email)) return problem(429, "Too many tries. Wait 15 minutes and try again.");

    if (mode === "signup") {
      const { rows } = await db.query<{ id: string }>("insert into users (email, password) values ($1, $2) on conflict (email) do nothing returning id", [email, await hashPassword(password)]);
      if (!rows[0]) return problem(409, "That account could not be created. If you already have one, sign in.");
      return reply({ email }, 201, { "Set-Cookie": await startSession(db, rows[0].id) });
    }
    const { rows } = await db.query<{ id: string; password: string }>("select id, password from users where email = $1", [email]);
    if (!(await verifyPassword(password, rows[0]?.password ?? null))) return problem(401, "The email or password is not right.");
    await clearAttempts(db, email);
    return reply({ email }, 200, { "Set-Cookie": await startSession(db, rows[0].id) });
  });

/** Deletes the account and everything stored with it. Asks for the password again. */
export const DELETE = (request: Request) =>
  withDb(request, async (db) => {
    const user = await userFrom(db, request);
    if (!user) return problem(401, "Sign in first.");
    const parsed = z.object({ password: z.string().min(1).max(200) }).safeParse(await readJson(request, 4096));
    if (!parsed.success) return problem(400, "Enter your password.");
    if (await tooMany(db, request, user.email)) return problem(429, "Too many tries. Wait 15 minutes and try again.");
    const { rows } = await db.query<{ password: string }>("select password from users where id = $1", [user.id]);
    if (!(await verifyPassword(parsed.data.password, rows[0]?.password ?? null))) return problem(401, "The password is not right.");
    await db.query("delete from users where id = $1", [user.id]);
    await clearAttempts(db, user.email);
    return reply({ deleted: true }, 200, { "Set-Cookie": clearCookie() });
  });
