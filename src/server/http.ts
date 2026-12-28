import { getDb, type Db } from "./db";

/** Private answers are never cached. */
export function reply(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export const problem = (status: number, error: string) => reply({ error }, status);

/** A change is accepted only from this site's own pages. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

/** Runs a handler with the database, and turns every failure into a plain answer without details. */
export async function withDb(request: Request, handler: (db: Db) => Promise<Response>): Promise<Response> {
  if (request.method !== "GET" && !sameOrigin(request)) return problem(403, "This request did not come from Evolve.");
  try {
    const db = await getDb();
    if (!db) return problem(503, "Accounts are not set up on this copy of Evolve.");
    return await handler(db);
  } catch (error) {
    // The code only. Messages and values can hold personal data.
    console.error("request failed", new URL(request.url).pathname, (error as { code?: string })?.code ?? "unknown");
    return problem(500, "Something went wrong on the server. Nothing was changed.");
  }
}

/** Reads a JSON body up to a size, or null if it is too large or not JSON. */
export async function readJson(request: Request, limit: number): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > limit || !request.body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size > limit) return null;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return null;
  }
}
