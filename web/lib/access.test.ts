import assert from "node:assert/strict";
import { test } from "node:test";
import { ACCESS_DAYS, allow, codeMatches, passFor, passValid, usableCode } from "./access.ts";

const CODE = "blue river 48 stones";
const DAY = 86_400_000;

test("a code must be long enough before the assistant turns on", () => {
  assert.equal(usableCode(undefined), false);
  assert.equal(usableCode("short"), false);
  assert.equal(usableCode("         a         "), false);
  assert.equal(usableCode(CODE), true);
});

test("the code must match exactly, apart from spaces at the ends", () => {
  assert.equal(codeMatches(CODE, CODE), true);
  assert.equal(codeMatches(` ${CODE}\n`, CODE), true);
  for (const wrong of ["Blue river 48 stones", CODE.slice(1), "", null, undefined, 5, { a: 1 }, CODE + "x".repeat(300)]) assert.equal(codeMatches(wrong, CODE), false);
});

test("a device's pass works until it expires, and only for the code it was made with", () => {
  const now = 1_790_000_000_000;
  const pass = passFor(CODE, now);
  assert.equal(passValid(pass, CODE, now + DAY), true);
  assert.equal(passValid(pass, CODE, now + (ACCESS_DAYS + 1) * DAY), false);
  assert.equal(passValid(pass, "another long code", now), false, "changing the code signs everyone out");
  assert.ok(!pass.includes("river"), "the pass does not contain the code");
});

test("a pass cannot be edited or made up", () => {
  const now = 1_790_000_000_000;
  const [expires, signature] = passFor(CODE, now).split(".");
  const later = String(Number(expires) + 365 * DAY);
  for (const bad of [undefined, "", ".", expires, `${later}.${signature}`, `${expires}.`, `${expires}.${signature}x`, `${expires}.${signature}.x`, `NaN.${signature}`, `-1.${signature}`]) {
    assert.equal(passValid(bad, CODE, now), false, String(bad));
  }
});

test("tries are limited per visitor and free up with time", () => {
  const seen = new Map<string, number[]>();
  for (let i = 0; i < 5; i++) assert.equal(allow(seen, "a", 5, 1000, i), true);
  assert.equal(allow(seen, "a", 5, 1000, 10), false);
  assert.equal(allow(seen, "b", 5, 1000, 10), true);
  assert.equal(allow(seen, "a", 5, 1000, 1004), true);
});
