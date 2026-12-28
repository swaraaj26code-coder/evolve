"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Alert, Loading } from "@/components/ui/states";
import { deleteAccount, resolveConflict, signIn, signOut, startSync, subscribeSync, syncOff, syncStatus, type SyncPhase } from "@/store/sync";

const FIELD = "mt-1.5 min-h-11 w-full rounded-md border border-control bg-paper px-3 font-normal";
const PHASE: Record<SyncPhase, string> = {
  idle: "Checking your account.", saving: "Saving.", saved: "Everything is saved to your account.", offline: "Not saved to your account yet. It will try again when the connection is back.",
  conflict: "Waiting for your choice.", expired: "You have been signed out. Sign in again to keep saving.",
};

export function AccountPanel() {
  const status = useSyncExternalStore(subscribeSync, syncStatus, syncOff);
  const [available, setAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    startSync();
    fetch("/api/account").then((r) => setAvailable(r.ok), () => setAvailable(false));
  }, []);

  if (available === null) return <Loading lines={2} label="Checking for an account" />;
  if (status.email && status.phase !== "expired") return <SignedIn email={status.email} phase={status.phase} />;
  if (!available) return <p className="max-w-[42rem] text-ink-soft">Accounts are off on this copy of Evolve, so your entries live only in this browser. Whoever runs the site can turn them on by connecting a database.</p>;
  return <>{status.phase === "expired" && <p role="alert" className="mb-4 font-medium">{PHASE.expired}</p>}<SignIn /></>;
}

function SignedIn({ email, phase }: { email: string; phase: SyncPhase }) {
  const [message, setMessage] = useState<string | null>(null), [busy, setBusy] = useState(false), [password, setPassword] = useState("");
  const run = async (task: () => Promise<string | null>) => { setBusy(true); setMessage(await task()); setBusy(false); };
  return (
    <div className="max-w-2xl space-y-5">
      <p>Signed in as <strong className="font-semibold">{email}</strong>. <span role="status">{PHASE[phase]}</span></p>
      {phase === "conflict" && (
        <Alert title="This browser and your account hold different entries">
          <p>Pick the one to keep. The other will be replaced, so download a backup first if you are unsure.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button size="sm" onClick={() => void resolveConflict("account")}>Keep the account&rsquo;s entries</Button>
            <Button size="sm" look="secondary" onClick={() => void resolveConflict("browser")}>Keep this browser&rsquo;s entries</Button>
          </div>
        </Alert>
      )}
      {message && <p role="alert" className="font-medium text-terracotta">{message}</p>}
      <div>
        <Button look="secondary" disabled={busy} onClick={() => void run(signOut)}>Sign out and clear this browser</Button>
        <p className="mt-2 text-sm text-ink-soft">Your entries stay in the account.</p>
      </div>
      <details>
        <summary className="link">Delete my account</summary>
        <form className="mt-3 max-w-sm" onSubmit={(e) => { e.preventDefault(); void run(() => deleteAccount(password)); }}>
          <p className="mb-3 text-sm text-ink-soft">This erases your sign-in and every entry, on the server and in this browser, at once. It cannot be undone.</p>
          <label className="font-medium">Your password<input className={FIELD} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <Button type="submit" className="mt-3" look="secondary" disabled={busy || !password}>Delete account and all entries</Button>
        </form>
      </details>
    </div>
  );
}

function SignIn() {
  const [mode, setMode] = useState<"signin" | "signup">("signin"), [email, setEmail] = useState(""), [password, setPassword] = useState(""), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const fresh = mode === "signup";
  return (
    <form className="max-w-sm space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(await signIn(mode, email, password)); setBusy(false); }}>
      <p className="text-ink-soft">An account keeps your entries when you clear this browser and brings them to your other devices. You do not need one to use Evolve.</p>
      <label className="block font-medium">Email<input className={FIELD} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="block font-medium">Password<input className={FIELD} type="password" autoComplete={fresh ? "new-password" : "current-password"} required minLength={fresh ? 12 : 1} maxLength={200} aria-describedby={fresh ? "password-hint" : undefined} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {fresh && <p id="password-hint" className="text-sm text-ink-soft">At least 12 characters. There is no password reset by email yet, so keep it in a password manager. Creating an account stores your health entries on this site&rsquo;s database until you delete them.</p>}
      {error && <p role="alert" className="font-medium text-terracotta">{error}</p>}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" disabled={busy}>{fresh ? "Create account" : "Sign in"}</Button>
        <Button look="quiet" onClick={() => { setMode(fresh ? "signin" : "signup"); setError(null); }}>{fresh ? "I have an account" : "Create an account"}</Button>
      </div>
    </form>
  );
}
