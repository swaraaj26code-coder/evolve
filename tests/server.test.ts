import assert from "node:assert/strict";
import { before, test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import * as account from "@/app/api/account/route";
import * as session from "@/app/api/session/route";
import * as stateRoute from "@/app/api/state/route";
import { prepare, setDb, type Db } from "@/server/db";
import { INITIAL_STATE } from "@/store/storage";

const HOST = "http://evolve.test", PASSWORD = "correct horse battery";
let db: Db;
before(async () => { db = await prepare(new PGlite() as unknown as Db); setDb(db); });

function ask(path: string, method: string, { body, cookie, origin = HOST, ip = "10.0.0.1" }: { body?: unknown; cookie?: string; origin?: string | null; ip?: string } = {}) {
  const headers = new Headers({ host: "evolve.test", "x-real-ip": ip });
  if (origin) headers.set("origin", origin);
  if (cookie) headers.set("cookie", cookie);
  return new Request(`${HOST}${path}`, { method, headers, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) });
}
const cookieOf = (r: Response) => r.headers.get("set-cookie")!.split(";")[0];
const join = async (email: string, ip = email) => cookieOf(await account.POST(ask("/api/account", "POST", { body: { mode: "signup", email, password: PASSWORD }, ip })));
const save = (cookie: string, revision: number, state: unknown = INITIAL_STATE) => stateRoute.PUT(ask("/api/state", "PUT", { cookie, body: { revision, state } }));
const load = async (cookie?: string) => { const r = await stateRoute.GET(ask("/api/state", "GET", { cookie })); return { code: r.status, body: await r.json() }; };

test("sign up, sign in and sign out", async () => {
  const made = await account.POST(ask("/api/account", "POST", { body: { mode: "signup", email: " A@Example.com ", password: PASSWORD } }));
  assert.equal(made.status, 201);
  assert.match(made.headers.get("set-cookie")!, /HttpOnly; SameSite=Lax/);
  assert.equal(made.headers.get("cache-control"), "no-store");
  const cookie = cookieOf(made);
  assert.equal((await (await account.GET(ask("/api/account", "GET", { cookie }))).json()).email, "a@example.com");
  assert.equal((await account.POST(ask("/api/account", "POST", { body: { mode: "signin", email: "a@example.com", password: "wrong" } }))).status, 401);
  assert.equal((await account.POST(ask("/api/account", "POST", { body: { mode: "signin", email: "nobody@example.com", password: "wrong" } }))).status, 401);
  assert.equal((await session.DELETE(ask("/api/session", "DELETE", { cookie }))).status, 200);
  assert.equal((await load(cookie)).code, 401, "the old cookie is dead");
});

test("neither passwords nor session tokens are stored readable", async () => {
  const cookie = await join("secret@example.com"), token = cookie.split("=")[1];
  const dump = JSON.stringify([(await db.query("select * from users")).rows, (await db.query("select * from sessions")).rows, (await db.query("select * from attempts")).rows]);
  assert.ok(!dump.includes(PASSWORD) && !dump.includes(token) && !dump.includes("10.0.0.1"));
});

test("weak or malformed sign-ups are refused", async () => {
  for (const body of [{ mode: "signup", email: "b@example.com", password: "short" }, { mode: "signup", email: "not-an-email", password: PASSWORD }, { mode: "admin", email: "b@example.com", password: PASSWORD }, "{", "[]"])
    assert.equal((await account.POST(ask("/api/account", "POST", { body, ip: "weak" }))).status, 400);
  await join("twice@example.com");
  assert.equal((await account.POST(ask("/api/account", "POST", { body: { mode: "signup", email: "twice@example.com", password: PASSWORD } }))).status, 409);
});

test("one person can never read or change another's entries", async () => {
  const one = await join("one@example.com"), two = await join("two@example.com");
  assert.equal((await save(one, 0, { ...INITIAL_STATE, answers: { age: 41 } })).status, 200);
  assert.deepEqual((await load(two)).body, { revision: 0, state: null });
  assert.equal((await save(two, 1, INITIAL_STATE)).status, 409, "a guessed revision changes nothing");
  assert.equal((await load(one)).body.state.answers.age, 41);
  assert.equal((await load()).code, 401);
  assert.equal((await load("evolve_session=made-up")).code, 401);
});

test("an older copy cannot overwrite a newer one", async () => {
  const cookie = await join("rev@example.com");
  assert.equal((await (await save(cookie, 0)).json()).revision, 1);
  assert.equal((await (await save(cookie, 1)).json()).revision, 2);
  assert.equal((await save(cookie, 1)).status, 409);
  assert.equal((await save(cookie, 0)).status, 409);
});

test("entries are validated, and example entries are refused", async () => {
  const cookie = await join("valid@example.com");
  assert.equal((await save(cookie, 0, { ...INITIAL_STATE, answers: { age: "old" } })).status, 400);
  assert.equal((await save(cookie, 0, { ...INITIAL_STATE, sample: true })).status, 400);
  assert.equal((await stateRoute.PUT(ask("/api/state", "PUT", { cookie, body: "x".repeat(5 * 1024 * 1024) }))).status, 400);
});

test("requests from other sites are refused", async () => {
  const cookie = await join("origin@example.com");
  for (const origin of ["https://evil.test", null, "null"]) assert.equal((await stateRoute.PUT(ask("/api/state", "PUT", { cookie, origin, body: { revision: 0, state: INITIAL_STATE } }))).status, 403);
});

test("guessing is slowed down", async () => {
  await join("guess@example.com");
  const codes = [];
  for (let i = 0; i < 11; i++) codes.push((await account.POST(ask("/api/account", "POST", { body: { mode: "signin", email: "guess@example.com", password: "nope" }, ip: `g${i}` }))).status);
  assert.equal(codes.at(-1), 429);
});

test("deleting an account removes every trace of it", async () => {
  const cookie = await join("gone@example.com");
  await save(cookie, 0);
  assert.equal((await account.DELETE(ask("/api/account", "DELETE", { cookie, body: { password: "wrong" } }))).status, 401);
  assert.equal((await account.DELETE(ask("/api/account", "DELETE", { cookie, body: { password: PASSWORD } }))).status, 200);
  assert.equal((await db.query("select 1 from users where email = 'gone@example.com'")).rows.length, 0);
  assert.equal((await db.query("select 1 from states s left join users u on u.id = s.user_id where u.id is null")).rows.length, 0);
  assert.equal((await load(cookie)).code, 401);
});

test("without a database the app says so instead of failing", async () => {
  setDb(null);
  assert.equal((await account.GET(ask("/api/account", "GET"))).status, 503);
  setDb(db);
});
