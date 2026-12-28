/**
 * Acceptance checks in a real Chrome, against a running production build:
 *   npm run build && npm start          (set DATABASE_URL to include the account part)
 *   npm run acceptance -- training      (or nutrition, health, performance, fallback, account)
 * It creates and deletes one test account. Entries are a made-up adult.
 */
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE || "http://localhost:3000", part = process.argv[2] ?? "training";
const adult = readFileSync(new URL("./acceptance-adult.json", import.meta.url), "utf8");
let bad = 0; const ok = (name, pass, extra = "") => { if (!pass) bad++; console.log(pass ? "PASS" : "FAIL", name, extra); };
async function open(browser, w = 1440, h = 900, extra = {}) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", isMobile: w < 700, hasTouch: w < 700, ...extra }), p = await c.newPage();
  p.setDefaultTimeout(12000); p.errors = []; p.net = [];
  p.on("pageerror", (e) => p.errors.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/favicon|40[0-9]/.test(m.text())) p.errors.push(m.text()); });
  p.on("response", async (r) => { try { const b = await r.request().sizes(); p.net.push({ url: r.url().replace(BASE, ""), size: b.responseBodySize }); } catch {} });
  return p;
}
const seed = async (p, text = adult) => { await p.goto(BASE + "/icon.svg"); await p.evaluate((t) => localStorage.setItem("evolve.state.v1", t), text); };
const state = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("evolve.state.v1")));
const parts = {
  async performance(b) {
    const three = /anatomy\.glb/;
    for (const [w, h, name] of [[1440, 900, "desktop"], [390, 844, "phone"]]) {
      for (const [url, budget, models] of [["/", 900, 0], ["/today", 900, 0], ["/body", 2600, 1], ["/training/exercises/back-squat", 2600, 1], ["/nutrition/lab", 1500, 0], ["/food-science", 900, 0], ["/health", 1100, 0]]) {
        const p = await open(b, w, h); await seed(p); p.net.length = 0;
        await p.goto(BASE + url, { waitUntil: "load" }); await p.waitForTimeout(2500);
        const total = Math.round(p.net.reduce((n, x) => n + x.size, 0) / 1024), glb = p.net.filter((x) => three.test(x.url)).length, over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), canvas = await p.locator("canvas").count();
        const paint = await p.evaluate(() => Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1));
        ok(`${name} ${url}`, total <= budget && glb === models && over <= 1 && canvas <= 1 && !p.errors.length, `${total} KB of ${budget}, models ${glb}, canvases ${canvas}, first paint ${paint} ms ${p.errors.join("|").slice(0, 300)}`);
        await p.context().close();
      }
    }
  },
  async training(b) {
    const p = await open(b); await seed(p);
    await p.goto(BASE + "/training"); const href = await p.locator('a[href^="/training/session/"]').first().getAttribute("href"); await p.goto(BASE + href);
    const weight = p.getByRole("spinbutton").first(); await weight.waitFor();
    const before = (await state(p)).sessions.length, inputs = p.getByRole("spinbutton");
    await inputs.nth(0).fill("40"); await inputs.nth(1).fill("8"); if (await inputs.count() > 2) await inputs.nth(2).fill("2");
    await p.getByRole("button", { name: /save|done|log/i }).first().click(); await p.waitForTimeout(400);
    const s = await state(p); ok("set is saved", s.sessions.length === before + 1 && Object.values(s.sessions.at(-1).sets).flat()[0]?.reps === 8);
    const slug = Object.keys(s.sessions.at(-1).sets)[0];
    await p.goto(BASE + "/training/exercises/" + slug); await p.waitForTimeout(800); ok("exercise history shows it", /40 kg × 8/.test(await p.locator("main").innerText()));
    await p.goto(BASE + "/body"); await p.getByText("My training", { exact: true }).click(); await p.waitForTimeout(1500); ok("body map counts it", /limited training exposure/i.test(await p.locator("main").innerText()));
    await p.goto(BASE + "/today"); await p.waitForTimeout(800); ok("dashboard counts it", /1 of \d sessions this week/.test(await p.locator("main").innerText()));
    ok("no errors", !p.errors.length, p.errors.join("|").slice(0, 300));
  },
  async nutrition(b) {
    const p = await open(b); await seed(p); await p.goto(BASE + "/nutrition/lab");
    const protein = async () => parseFloat(await p.locator('[data-nutrient="protein"]').innerText().then((t) => t.replace(/at least /, "")));
    const grams = p.getByRole("spinbutton").first(); await grams.waitFor(); const a = await protein(); await grams.fill("200"); await p.waitForTimeout(200); const c = await protein();
    ok("totals follow grams", c > a + 20, `${a} g to ${c} g`);
    await p.getByRole("combobox", { name: /weighed raw or cooked/ }).first().selectOption("cooked"); await p.waitForTimeout(200); const d = await protein();
    ok("cooked weight is converted", d < c - 10 && /g cooked ÷/.test(await p.locator("main").innerText()), `${d} g`);
    await p.getByPlaceholder("Add a food").fill("paneer"); await p.getByRole("button", { name: /Paneer/ }).first().click(); await p.waitForTimeout(300); ok("food can be added", await protein() > d);
    await p.getByRole("button", { name: /Remove Paneer/ }).click(); await p.waitForTimeout(200); ok("food can be removed", Math.abs(await protein() - d) < 0.6);
    await p.getByLabel("Meal name").fill("Test thali"); await p.getByRole("button", { name: "Save meal" }).click(); await p.getByRole("button", { name: "I ate this today" }).click(); await p.waitForTimeout(300);
    const s = await state(p); ok("meal saved and eaten", s.meals.length === 1 && s.intake.length === 1);
    await p.locator("#week select").nth(1).selectOption({ label: "Test thali" }); await p.waitForTimeout(300); ok("meal planned", Object.keys((await state(p)).mealPlan).length === 1);
    await p.getByLabel(/This meal against/).selectOption({ index: 2 }); ok("comparison shows", await p.getByRole("region", { name: "Comparison" }).isVisible());
    await p.goto(BASE + "/today"); await p.waitForTimeout(800); const text = await p.locator("main").innerText(); ok("dashboard counts intake", /1 meal recorded today/.test(text));
    ok("no errors", !p.errors.length, p.errors.join("|").slice(0, 300));
  },
  async health(b) {
    const p = await open(b, 390, 844); await seed(p); await p.goto(BASE + "/health");
    await p.locator("#metric").selectOption("ferritin"); await p.locator("#metric-value").fill("9999"); ok("impossible value refused", await p.getByRole("button", { name: "Save measurement" }).isDisabled());
    await p.locator("#metric-value").fill("48"); await p.locator("#metric-checked").check(); await p.getByRole("button", { name: "Save measurement" }).click(); await p.waitForTimeout(300);
    const m = (await state(p)).measurements[0]; ok("lab value keeps its details", m?.value === 48 && m.source === "lab" && m.verified && !!m.date && !!m.method, JSON.stringify(m)); ok("listed with source", /Laboratory/.test(await p.locator("#measurements").innerText()));
    await seed(p, JSON.stringify({ version: 1, answers: {}, days: {}, bloodPressure: [], sessions: [] })); await p.goto(BASE + "/today"); await p.waitForTimeout(800); ok("new person is told numbers are not theirs", /reference Indian adult and not for you/.test(await p.locator("main").innerText()));
    await p.goto(BASE + "/health"); await p.waitForTimeout(500); ok("no invented health data", /Nothing recorded yet/.test(await p.locator("#measurements").innerText()));
    ok("no errors", !p.errors.length, p.errors.join("|").slice(0, 300));
  },
  async account(b) {
    const p = await open(b), mail = `test${process.pid}@example.org`, pass = "correct horse battery"; await seed(p); await p.goto(BASE + "/profile");
    await p.getByRole("button", { name: "Create an account" }).click(); await p.getByLabel("Email").fill(mail); await p.getByLabel(/^Password/).fill(pass); await p.getByRole("button", { name: "Create account" }).click();
    await p.getByText("Signed in as").waitFor(); await p.getByText("Everything is saved").waitFor(); ok("sign-up saves entries", true);
    const cookie = (await p.context().cookies())[0]; ok("cookie is locked down", cookie.httpOnly && cookie.secure && cookie.sameSite === "Lax");
    const q = await open(b, 390, 844); await q.goto(BASE + "/profile"); await q.getByLabel("Email").fill(mail); await q.getByLabel(/^Password/).fill("wrong password 123"); await q.getByRole("button", { name: "Sign in", exact: true }).click(); await q.getByRole("alert").filter({ hasText: /\w/ }).first().waitFor(); ok("wrong password refused", !(await q.context().cookies()).length);
    await q.getByLabel(/^Password/).fill(pass); await q.getByRole("button", { name: "Sign in", exact: true }).click(); await q.getByText("Signed in as").waitFor(); await q.waitForTimeout(800);
    const got = await state(q), want = JSON.parse(adult); let same = true; try { assert.deepStrictEqual(got.answers, want.answers); assert.deepStrictEqual(got.days, want.days); } catch (e) { same = e.message.slice(0, 600); } ok("second device gets the entries", same === true, same === true ? Object.keys(got.answers).length + " answers" : same);
    const anon = await open(b), r = await anon.request.get(BASE + "/api/state"), x = await p.request.put(BASE + "/api/state", { headers: { origin: "https://evil.example" }, data: {} }); ok("strangers are refused", r.status() === 401 && x.status() === 403, `${r.status()} ${x.status()}`);
    await p.getByText("Delete my account").click(); await p.getByLabel("Your password").fill(pass); await p.getByRole("button", { name: /Delete account and all/ }).click(); await p.getByRole("button", { name: "Create an account" }).waitFor();
    const gone = await q.request.get(BASE + "/api/state"); ok("deleting erases every session", gone.status() === 401); ok("no errors", !p.errors.length && !q.errors.length, [...p.errors, ...q.errors].join("|").slice(0, 400));
  },
  async fallback(b) {
    const p = await open(b); await seed(p);
    for (const [url, words] of [["/body", /flat version/], ["/training/exercises/back-squat", /flat version/], ["/nutrition/lab", /flat version/], ["/food-science", null]]) { await p.goto(BASE + url); if (!words) await p.getByRole("button", { name: "Open the animation" }).click(); await p.waitForTimeout(1500); const t = await p.locator("main").innerText(); ok(`without WebGL ${url}`, /flat version/.test(t) && t.length > 400 && (await p.locator("canvas").count()) === 0 && !p.errors.length, p.errors.join("|").slice(0, 300)); }
  },
};
(async () => {
  const b = await chromium.launch({ channel: "chrome", args: part === "fallback" ? ["--disable-gpu", "--disable-3d-apis"] : ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
  try { await parts[part](b); } catch (e) { ok(part + " crashed", false, e.message.slice(0, 500)); }
  await b.close(); console.log(part, bad ? `${bad} FAILED` : "all passed");
  process.exitCode = bad ? 1 : 0;
})();
