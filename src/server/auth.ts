import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual, type ScryptOptions } from "node:crypto";
import type { Db } from "./db";

const scrypt = (password: string, salt: Buffer, length: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scryptCallback(password, salt, length, options, (error, key) => (error ? reject(error) : resolve(key))));

const COST = { N: 2 ** 15, r: 8, p: 3 }, MAX_MEMORY = 64 * 1024 * 1024;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16), key = await scrypt(password.normalize("NFKC"), salt, 32, { ...COST, maxmem: MAX_MEMORY });
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

/** Checked when the email is unknown, so a wrong email takes as long as a wrong password. */
let decoy: Promise<string> | null = null;

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const [, N, r, p, salt, key] = (stored ?? (await (decoy ??= hashPassword(randomBytes(16).toString("hex"))))).split("$");
  const expected = Buffer.from(key, "base64");
  const actual = await scrypt(password.normalize("NFKC"), Buffer.from(salt, "base64"), expected.length, { N: Number(N), r: Number(r), p: Number(p), maxmem: MAX_MEMORY });
  return timingSafeEqual(actual, expected) && stored !== null;
}

const sha = (value: string) => createHash("sha256").update(value).digest("hex");

export const COOKIE = "evolve_session";
const DAYS = 30;

const cookie = (value: string, age: number) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;
export const clearCookie = () => cookie("", 0);

/** Starts a session. Only a hash of the token is stored, so a leaked table cannot be used to sign in. */
export async function startSession(db: Db, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.query("delete from sessions where expires_at < now()");
  await db.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))", [sha(token), userId, DAYS]);
  return cookie(token, DAYS * 86_400);
}

function tokenFrom(request: Request): string | null {
  const found = request.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return found?.slice(COOKIE.length + 1) || null;
}

export interface User { id: string; email: string }

export async function userFrom(db: Db, request: Request): Promise<User | null> {
  const token = tokenFrom(request);
  if (!token) return null;
  const { rows } = await db.query<User>("select u.id, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()", [sha(token)]);
  return rows[0] ?? null;
}

export async function endSession(db: Db, request: Request) {
  const token = tokenFrom(request);
  if (token) await db.query("delete from sessions where token_hash = $1", [sha(token)]);
}

const WINDOW = "15 minutes";

/** Counts an attempt and says whether there have been too many. Addresses are stored hashed and for a day at most. */
export async function tooMany(db: Db, request: Request, email: string): Promise<boolean> {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const limits: [string, number][] = [[sha(`email:${email}`), 10], [sha(`ip:${ip}`), 40]];
  await db.query("delete from attempts where at < now() - interval '1 day'");
  let blocked = false;
  for (const [key, most] of limits) {
    await db.query("insert into attempts (key) values ($1)", [key]);
    const { rows } = await db.query<{ n: number }>(`select count(*)::int as n from attempts where key = $1 and at > now() - interval '${WINDOW}'`, [key]);
    if (rows[0].n > most) blocked = true;
  }
  return blocked;
}

export async function clearAttempts(db: Db, email: string) {
  await db.query("delete from attempts where key = $1", [sha(`email:${email}`)]);
}
