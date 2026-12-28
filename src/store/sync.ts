import type { EvolveState } from "@/models/log";
import { INITIAL_STATE, parseState } from "./storage";
import { onChange, readCurrent, updateState } from "./use-evolve";

/**
 * Keeps an account copy of the browser's entries. The browser copy is always the one pages read.
 * The server only accepts a change made on top of the version this browser last saw, so nothing is overwritten unseen.
 */
export const SYNC_KEY = "evolve.sync.v1";
interface Meta { email: string; revision: number; dirty: boolean }

export type SyncPhase = "idle" | "saving" | "saved" | "offline" | "conflict" | "expired";
export interface SyncStatus { email: string | null; phase: SyncPhase; remote?: { revision: number; state: EvolveState } }

const OFF: SyncStatus = { email: null, phase: "idle" };
let status = OFF, timer: ReturnType<typeof setTimeout> | undefined, applying = false, busy = false;
const listeners = new Set<() => void>();

export const subscribeSync = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
export const syncStatus = () => status;
export const syncOff = () => OFF;
function set(next: Partial<SyncStatus>) { status = { ...status, ...next }; for (const l of listeners) l(); }

function readMeta(): Meta | null {
  try { return JSON.parse(localStorage.getItem(SYNC_KEY) ?? "null") as Meta | null; } catch { return null; }
}
function writeMeta(meta: Meta | null) {
  try { if (meta) localStorage.setItem(SYNC_KEY, JSON.stringify(meta)); else localStorage.removeItem(SYNC_KEY); } catch { /* storage is blocked; StorageNotice says so */ }
}

async function call(path: string, method = "GET", body?: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
  try {
    const response = await fetch(path, { method, credentials: "same-origin", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
    return { status: response.status, data: (await response.json().catch(() => ({}))) as Record<string, unknown> };
  } catch {
    return { status: 0, data: { error: "The server could not be reached. Check your connection." } };
  }
}

function apply(state: EvolveState) {
  applying = true;
  updateState(() => state);
  applying = false;
}

const blank = (s: EvolveState) => JSON.stringify({ ...INITIAL_STATE, ...s }) === JSON.stringify(INITIAL_STATE);

export async function push(): Promise<void> {
  clearTimeout(timer);
  const meta = readMeta(), state = readCurrent();
  if (!meta || !meta.dirty || busy || status.phase === "conflict" || state.sample) return;
  busy = true;
  set({ phase: "saving" });
  const { status: code, data } = await call("/api/state", "PUT", { revision: meta.revision, state });
  busy = false;
  if (code === 200) {
    const again = readCurrent() !== state;
    writeMeta({ ...meta, revision: data.revision as number, dirty: again });
    set({ phase: again ? "saving" : "saved" });
    if (again) schedule();
  } else if (code === 409) await pull();
  else if (code === 401) set({ phase: "expired" });
  else set({ phase: "offline" });
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => void push(), 1500);
}

/** Looks for newer entries. Takes them if this browser has nothing unsaved; otherwise asks. */
export async function pull(): Promise<void> {
  const meta = readMeta();
  if (!meta || busy) return;
  const { status: code, data } = await call("/api/state");
  if (code === 401) return set({ phase: "expired" });
  if (code !== 200) return set({ phase: "offline" });
  const revision = data.revision as number, remote = data.state ? parseState(JSON.stringify(data.state)) : null;
  if (!remote || revision === meta.revision) {
    if (!remote) writeMeta({ ...meta, revision: 0, dirty: true });
    set({ phase: "saved" });
    return push();
  }
  const local = readCurrent();
  if (!meta.dirty || blank(local) || JSON.stringify(local) === JSON.stringify(remote)) {
    writeMeta({ ...meta, revision, dirty: false });
    apply(remote);
    set({ phase: "saved" });
  } else set({ phase: "conflict", remote: { revision, state: remote } });
}

export async function resolveConflict(keep: "browser" | "account") {
  const meta = readMeta(), remote = status.remote;
  if (!meta || !remote) return;
  writeMeta({ ...meta, revision: remote.revision, dirty: keep === "browser" });
  if (keep === "account") apply(remote.state);
  set({ phase: "saved", remote: undefined });
  await push();
}

/** Returns a message when it did not work. */
export async function signIn(mode: "signup" | "signin", email: string, password: string): Promise<string | null> {
  const { status: code, data } = await call("/api/account", "POST", { mode, email, password });
  if (code !== 200 && code !== 201) return (data.error as string) ?? "That did not work. Try again.";
  writeMeta({ email: data.email as string, revision: 0, dirty: true });
  set({ email: data.email as string, phase: "saving", remote: undefined });
  listen();
  await pull();
  return null;
}

/** Signs out and clears this browser, but only once everything is safely in the account. */
export async function signOut(): Promise<string | null> {
  await push();
  if (readMeta()?.dirty && status.phase !== "expired" && !readCurrent().sample) return "Some entries are not saved to your account yet. Try again when you are online, or download a backup first.";
  const { status: code } = await call("/api/session", "DELETE");
  if (code !== 200) return "The server could not be reached, so you are still signed in.";
  forget();
  return null;
}

export async function deleteAccount(password: string): Promise<string | null> {
  const { status: code, data } = await call("/api/account", "DELETE", { password });
  if (code !== 200) return (data.error as string) ?? "The account was not deleted.";
  forget();
  return null;
}

function forget() {
  onChange(undefined);
  writeMeta(null);
  updateState(() => ({ ...INITIAL_STATE }));
  set({ ...OFF, remote: undefined });
}

function listen() {
  onChange(() => {
    const meta = readMeta();
    if (!meta || applying) return;
    if (!meta.dirty) writeMeta({ ...meta, dirty: true });
    schedule();
  });
}

let started = false;
/** Called once a page is open, and only if this browser has an account. */
export function startSync() {
  const meta = readMeta();
  if (started || !meta) return;
  started = true;
  set({ email: meta.email });
  listen();
  void pull();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void pull(); else void push(); });
  window.addEventListener("online", () => void pull());
}
