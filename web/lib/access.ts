// Who may use the assistant. The site itself has no login and stays public to anyone with
// the address; the assistant spends money on every question and is meant for one reader, so
// it asks once per device for a code. The code is the ASSISTANT_CODE environment variable;
// what a device keeps is a signed expiry date, not the code. Changing the code signs every
// device out.

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE = "nepse-assistant";
export const ACCESS_DAYS = 180;
/** Shorter codes could be guessed; the assistant stays off until a longer one is set. */
export const CODE_MIN = 10;

const digest = (value: string) => createHash("sha256").update(value).digest();
const sign = (code: string, expires: number) => createHmac("sha256", digest(`nepse-assistant:${code}`)).update(`v1.${expires}`).digest("base64url");

export function usableCode(code: string | undefined): code is string {
  return typeof code === "string" && code.trim().length >= CODE_MIN;
}

/** The assistant appears only when its key and a long enough code are both set in Vercel. */
export function assistantReady(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY) && usableCode(process.env.ASSISTANT_CODE);
}

/** Spaces at the ends are forgiven (phones add them); nothing else is. */
export function codeMatches(typed: unknown, code: string): boolean {
  if (typeof typed !== "string" || typed.length > 200) return false;
  return timingSafeEqual(digest(typed.trim()), digest(code.trim()));
}

export function passFor(code: string, now = Date.now()): string {
  const expires = now + ACCESS_DAYS * 86_400_000;
  return `${expires}.${sign(code.trim(), expires)}`;
}

export function passValid(pass: string | undefined, code: string, now = Date.now()): boolean {
  const [expires, signature, extra] = (pass ?? "").split(".");
  if (!signature || extra !== undefined || !/^\d{13}$/.test(expires) || Number(expires) <= now) return false;
  return timingSafeEqual(digest(signature), digest(sign(code.trim(), Number(expires))));
}

/** At most `limit` in `windowMs` per key. Kept in the server's memory, so it is a brake, not a wall. */
export function allow(seen: Map<string, number[]>, key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const recent = (seen.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    seen.set(key, recent);
    return false;
  }
  recent.push(now);
  seen.set(key, recent);
  if (seen.size > 500) for (const [k, v] of seen) if (!v.some((t) => now - t < windowMs)) seen.delete(k);
  return true;
}
