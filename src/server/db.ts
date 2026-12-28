import { Pool } from "pg";

/** The only thing the app needs from a database, so tests can hand in an in-process Postgres. */
export interface Db {
  query<T = Record<string, unknown>>(text: string, values?: unknown[]): Promise<{ rows: T[] }>;
}

export const SCHEMA = [
  `create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    password text not null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists sessions (
    token_hash text primary key,
    user_id uuid not null references users(id) on delete cascade,
    expires_at timestamptz not null
  )`,
  `create index if not exists sessions_user on sessions(user_id)`,
  `create table if not exists states (
    user_id uuid primary key references users(id) on delete cascade,
    revision integer not null default 1,
    data jsonb not null,
    updated_at timestamptz not null default now()
  )`,
  `create table if not exists attempts (
    key text not null,
    at timestamptz not null default now()
  )`,
  `create index if not exists attempts_key on attempts(key, at)`,
];

let ready: Promise<Db> | null = null;

export async function prepare(db: Db): Promise<Db> {
  for (const statement of SCHEMA) await db.query(statement);
  return db;
}

/** Null when no database is configured: the app then keeps everything in the browser. */
export function getDb(): Promise<Db> | null {
  if (!ready && process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 8_000 });
    pool.on("error", () => undefined);
    ready = prepare(pool as unknown as Db).catch((error: unknown) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

/** For tests. */
export function setDb(db: Db | null) {
  ready = db ? Promise.resolve(db) : null;
}
