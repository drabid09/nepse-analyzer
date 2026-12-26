// The check every assistant route makes first: is it set up, did the request come from this
// site, and has this device entered the code?

import "server-only";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, assistantReady, passValid } from "./access";

export const reply = (status: number, body: Record<string, unknown>) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Browsers send Origin with every POST; another site's page cannot fake it. */
function fromThisSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return origin !== null && new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function refuseStrangers(request: Request): Response | null {
  if (!assistantReady()) return reply(404, { error: "The assistant is not set up yet." });
  return fromThisSite(request) ? null : reply(403, { error: "Not allowed." });
}

export async function gate(request: Request): Promise<Response | null> {
  const refused = refuseStrangers(request);
  if (refused) return refused;
  const pass = (await cookies()).get(ACCESS_COOKIE)?.value;
  return passValid(pass, process.env.ASSISTANT_CODE!) ? null : reply(401, { error: "Please enter your code." });
}

/** The visitor's address, as Vercel reports it, for the limits. */
export const visitor = (request: Request) => (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
