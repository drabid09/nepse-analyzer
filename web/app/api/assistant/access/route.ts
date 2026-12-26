import { cookies } from "next/headers";
import { ACCESS_COOKIE, ACCESS_DAYS, allow, codeMatches, passFor } from "@/lib/access";
import { refuseStrangers, reply, visitor } from "@/lib/gate";

const tries = new Map<string, number[]>();
const cookie = { httpOnly: true, sameSite: "strict" as const, path: "/api/assistant", secure: process.env.NODE_ENV === "production" };

/** Checks the code and remembers this device. */
export async function POST(request: Request) {
  const refused = refuseStrangers(request);
  if (refused) return refused;
  // Five tries in ten minutes per visitor, and thirty from everyone together.
  if (!allow(tries, visitor(request), 5, 600_000) || !allow(tries, "everyone", 30, 600_000)) {
    return reply(429, { error: "Too many tries. Please wait ten minutes." });
  }
  const body = await request.json().catch(() => null);
  if (!codeMatches(body?.code, process.env.ASSISTANT_CODE!)) return reply(401, { error: "That code is not right." });
  (await cookies()).set(ACCESS_COOKIE, passFor(process.env.ASSISTANT_CODE!), { ...cookie, maxAge: ACCESS_DAYS * 86_400 });
  return reply(200, { ok: true });
}

/** Forgets this device. */
export async function DELETE(request: Request) {
  const refused = refuseStrangers(request);
  if (refused) return refused;
  (await cookies()).set(ACCESS_COOKIE, "", { ...cookie, maxAge: 0 });
  return reply(200, { ok: true });
}
