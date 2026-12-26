import assert from "node:assert/strict";
import { test } from "node:test";
import { composeBrief, noteFor, type BriefRow } from "./brief.ts";

const row = (symbol: string, extra: Partial<BriefRow> = {}): BriefRow =>
  ({ symbol, close: 500, change: 0.5, call: "hold", callBefore: "hold", place: 100, placeBefore: 100, ranked: 200, fifth: 3, dataOk: true, ...extra });
const input = (rows: BriefRow[], stocks: string[] = []) =>
  ({ date: "2026-12-23", index: 2600, indexChange: -0.4, turnover: 4e9, up: 100, down: 150, rows, stocks, problems: [] });

test("the most important change is the note", () => {
  assert.equal(noteFor(row("A")), null);
  assert.equal(noteFor(row("A", { call: "buy" })), "Call changed from hold to buy");
  assert.equal(noteFor(row("A", { call: "buy", dataOk: false })), "Data check failed today, so there is no call");
  assert.equal(noteFor(row("A", { place: 60 })), "Up 40 places in the AI ranking, to 60 of 200");
  assert.equal(noteFor(row("A", { place: 140 })), "Down 40 places in the AI ranking, to 140 of 200");
  assert.equal(noteFor(row("A", { place: 90, change: -5 })), "A large move for one day");
  assert.equal(noteFor(row("A", { callBefore: null, placeBefore: null })), null, "a first day has nothing to compare with");
  assert.equal(noteFor(row("A", { call: null, callBefore: "avoid" })), null, "both mean no call");
});

test("his stocks with news come first, then in his own order", () => {
  const b = composeBrief(input([row("A"), row("B", { call: "sell" }), row("C")], ["C", "A", "B", "GONE"]));
  assert.deepEqual(b.mine.map((r) => r.symbol), ["B", "C", "A"]);
  assert.deepEqual(b.missing, ["GONE"]);
});

test("the top ten are in order, and newcomers are named only when there is a day before", () => {
  const rows = Array.from({ length: 30 }, (_, i) => row(`S${i + 1}`, { place: i + 1, placeBefore: i === 2 ? 25 : i + 1 })).reverse();
  const b = composeBrief(input(rows));
  assert.deepEqual(b.top.map((r) => r.place), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(b.entered, ["S3"]);
  assert.deepEqual(composeBrief(input(rows.map((r) => ({ ...r, placeBefore: null })))).entered, []);
});

test("changed calls leave out companies whose data check failed", () => {
  const b = composeBrief(input([row("A", { call: "buy" }), row("B", { call: "sell", callBefore: "buy" }), row("C", { call: "buy", dataOk: false }), row("D", { call: "buy", callBefore: null })]));
  assert.deepEqual([b.newBuys, b.newSells], [["A"], ["B"]]);
});

test("it works before the ranking exists and with no stars", () => {
  const b = composeBrief(input([row("A", { place: null, placeBefore: null, ranked: null, fifth: null })]));
  assert.deepEqual([b.top, b.entered, b.mine, b.missing], [[], [], [], []]);
});
