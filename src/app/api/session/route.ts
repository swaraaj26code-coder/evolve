import { clearCookie, endSession } from "@/server/auth";
import { reply, withDb } from "@/server/http";

/** Signs out. */
export const DELETE = (request: Request) =>
  withDb(request, async (db) => {
    await endSession(db, request);
    return reply({ email: null }, 200, { "Set-Cookie": clearCookie() });
  });
