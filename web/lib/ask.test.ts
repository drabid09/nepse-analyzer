import assert from "node:assert/strict";
import { test } from "node:test";
import { answerIn, findCompanies, firstToSpeak, freshFirst, linkMarks, strayFigures, takeDeltas, understand, type Named, type Outcome } from "./ask.ts";

const all: Named[] = [
  ["NABIL", "Nabil Bank Limited", "Commercial Banks"], ["EBL", "Everest Bank Limited", "Commercial Banks"], ["HEI", "Himalayan Everest Insurance Limited", "Non Life Insurance"],
  ["API", "API POWER COMPANY LIMITED", "Hydro Power"], ["UPPER", "Upper Tamakoshi Hydropower Limited", "Hydro Power"], ["MEN", "Mountain Energy Nepal Limited", "Hydro Power"],
  ["CIT", "Citizen Investment Trust", "Investment"], ["BFC", "Best Finance Co. Limited", "Finance"], ["USHEC", "Upper solu Electric company Limited", "Hydro Power"], ["NICA", "NIC ASIA Bank Limited", "Commercial Banks"],
  ["NTC", "Nepal Doorsanchar Company Limited", "Others"], ["NLIC", "Nepal Life Insurance Company Limited", "Life Insurance"], ["CBBL", "Chhimek Laghubitta Bittiya Sanstha Limited", "Microfinance"],
].map(([symbol, name, sector]) => ({ symbol, name, sector }));

test("companies are found by symbol or by name", () => {
  assert.deepEqual(findCompanies("Compare nabil and NTC", all), ["NABIL", "NTC"]);
  assert.deepEqual(findCompanies("What about Everest bank?", all), ["EBL"]);
  assert.deepEqual(findCompanies("Is chhimek good?", all), ["CBBL"]);
  assert.deepEqual(findCompanies("upper tamakoshi news", all), ["UPPER"]);
  assert.deepEqual(findCompanies("nabil bank or everest bank, or nic asia?", all), ["NABIL", "EBL", "NICA"]);
  assert.deepEqual(findCompanies("nepal life and upper solu", all), ["NLIC", "USHEC"]);
  assert.deepEqual(findCompanies("upper ko news", all), ["UPPER"]);
  assert.deepEqual(findCompanies("nepal telecom ko dividend", all), ["NTC"]);
  assert.deepEqual(findCompanies("How is the market in Nepal, any bank or insurance company?", all), []);
});

test("everyday words are not taken for symbols unless in capitals", () => {
  assert.deepEqual(findCompanies("what do rich men buy", all), []);
  for (const q of ["How far can I trust the ranking?", "Which sectors are doing best?", "best finance companies", "my first investment"]) assert.deepEqual(findCompanies(q, all), [], q);
  assert.deepEqual(findCompanies("what about MEN", all), ["MEN"]);
  assert.deepEqual(findCompanies("WHAT DO MEN BUY, IS NABIL OK", all), ["NABIL"]);
});

test("the topic decides what is looked up", () => {
  assert.deepEqual(understand("How are my stocks?", "", all), { companies: [], sectors: [], mine: true, history: false, record: false });
  assert.deepEqual(understand("Which hydro shares are best?", "", all).sectors, ["Hydro Power"]);
  assert.deepEqual(understand("Best commercial banks", "", all).sectors, ["Commercial Banks"]);
  assert.equal(understand("How did NABIL do over the last 5 years?", "", all).history, true);
  assert.equal(understand("How far can I trust the AI ranking?", "", all).record, true);
  assert.equal(understand("What looks strongest right now?", "", all).record, false);
  assert.equal(understand("मेरो सेयर कस्तो छ?", "", all).mine, true);
});

test("a follow-up is about the companies of the answer before it", () => {
  const before = "[EBL](/c/EBL) leads, then [NTC](/c/NTC) and [GONE](/c/GONE).";
  assert.deepEqual(understand("Why is that?", before, all).companies, ["EBL", "NTC"]);
  assert.deepEqual(understand("And NABIL?", before, all).companies, ["NABIL"]);
  assert.deepEqual(understand("What about my stocks?", before, all).companies, []);
});

test("a stream cut anywhere gives the same text", () => {
  const line = (o: unknown) => `data: ${JSON.stringify(o)}\r\n\r\n`;
  const stream = line({ choices: [{ delta: { role: "assistant", content: "नेप्से " } }] }) + line({ choices: [{ delta: { content: "up" } }] }) + line({ choices: [{ delta: {}, finish_reason: "stop" }] }) + "data: [DONE]\n\n";
  for (let cut = 0; cut <= stream.length; cut++) {
    const a = takeDeltas(stream.slice(0, cut)), b = takeDeltas(a.rest + stream.slice(cut));
    assert.equal(a.text + b.text, "नेप्से up");
    assert.equal(a.finish ?? b.finish, "stop");
    assert.equal(a.failed || b.failed, false);
  }
  assert.equal(takeDeltas('data: {"error":{"code":503}}\n').failed, true);
  assert.equal(takeDeltas(": keep-alive\n\n").failed, false);
});

test("news marks become links however the text is split", () => {
  const news = [{ title: "A", url: "https://a.example/1" }, { title: "B", url: "https://b.example/2" }];
  const text = "Deposits rose [n2]. Both [n1, n2] agree; [n9] does not exist, [NABIL](/c/NABIL) stays.";
  const want = "Deposits rose ([source](https://b.example/2)). Both ([source](https://a.example/1)) ([source](https://b.example/2)) agree; does not exist, [NABIL](/c/NABIL) stays.";
  for (let cut = 0; cut <= text.length; cut++) {
    const a = linkMarks(text.slice(0, cut), news), b = linkMarks(a.rest + text.slice(cut), news, true);
    assert.equal(a.text + b.text, want, `cut at ${cut}`);
    assert.equal(a.used.length + b.used.length, 3);
  }
  assert.equal(linkMarks("ends with [n", news, true).text, "ends with [n");
  // 26 Dec 2026, live: the lighter model puts the date inside the mark, and the source was lost.
  const dated = "Deposits rose [n1, 25 Dec]. Bonds [23 Dec, n2]; both [n1; n2 | 20 Dec]. [news](/c/NABIL) [n9, 1 Dec]";
  const linked = "Deposits rose (25 Dec) ([source](https://a.example/1)). Bonds [23 Dec, n2]; both (20 Dec) ([source](https://a.example/1)) ([source](https://b.example/2)). [news](/c/NABIL) (1 Dec)";
  for (let cut = 0; cut <= dated.length; cut++) {
    const a = linkMarks(dated.slice(0, cut), news), b = linkMarks(a.rest + dated.slice(cut), news, true);
    assert.equal(a.text + b.text, linked, `cut at ${cut}`);
  }
});

test("figures that are not in the data are caught; rounding, lakh and crore are not", () => {
  const given = [{ close: 512.5, change: -1.834, turnover_lakh: 812.4, cap_crore: 6543, rose: 0.5 }, "the top fifth rose 50%"];
  assert.deepEqual(strayFigures("Rs 512.50, down 1.83%, about Rs 8.12 crore traded, worth Rs 6,543 crore, rose 50% of the time", given), []);
  assert.deepEqual(strayFigures("Rs 513, down 1.8%", given), []);
  assert.deepEqual(strayFigures("Rs 540.20 and up 12.5%", given), ["Rs 540.20", "12.5%"]);
  assert.deepEqual(strayFigures("Since 2017, 3 of 5 companies, [x](https://a.example/99%25)", given), []);
});

test("whole-number prices in a table row are found", () => {
  // 26 Dec 2026, live: [287,1.23] was read as 2871.23, so the right price got a warning.
  const given = { best: [["NMB", "Commercial Banks", 287, 1.23, 430, "buy", 74, 4, 5], ["SBL", "Commercial Banks", 438, 1, 120, "buy", 73, 10, 5]] };
  assert.deepEqual(strayFigures("NMB at Rs 287, up 1.23%, and SBL at Rs 438", given), []);
  assert.deepEqual(strayFigures("NMB at Rs 2,871.23", given), ["Rs 2,871.23"]);
});

/** Models that say `words` after `after` ms (never, if left out) or end with an outcome; notes who was asked and who was stopped. */
function stage(parts: Record<string, { after?: number; says?: string[]; ends: Outcome }>) {
  const asked: string[] = [], stopped: string[] = [], heard: string[] = [];
  const ask = (model: string, write: (t: string) => void, signal: AbortSignal) => new Promise<Outcome>((resolve) => {
    asked.push(model);
    const p = parts[model];
    const timer = p.after === undefined ? undefined : setTimeout(() => { for (const w of p.says ?? []) write(w); resolve(p.ends); }, p.after);
    signal.addEventListener("abort", () => { clearTimeout(timer); stopped.push(model); resolve("failed"); });
  });
  return { asked, stopped, heard, ask, write: (t: string) => { heard.push(t); } };
}
const never = new AbortController().signal;

test("a quick answer costs one request", async () => {
  const s = stage({ a: { after: 5, says: ["one ", "two"], ends: "done" }, b: { after: 1, says: ["no"], ends: "done" } });
  assert.deepEqual(await firstToSpeak(["a", "b"], s.ask, s.write, never, 60), { model: "a", outcome: "done", busy: false });
  assert.deepEqual([s.asked, s.heard.join("")], [["a"], "one two"]);
});

test("a silent model is overtaken by the next one and stopped", async () => {
  const s = stage({ a: { ends: "done" }, b: { after: 5, says: ["from b"], ends: "done" } });
  assert.deepEqual(await firstToSpeak(["a", "b"], s.ask, s.write, never, 20), { model: "b", outcome: "done", busy: false });
  assert.deepEqual([s.asked, s.heard, s.stopped.includes("a")], [["a", "b"], ["from b"], true]);
});

test("a slow model may still be the first to answer, and then the others are stopped", async () => {
  const s = stage({ a: { after: 40, says: ["from a"], ends: "done" }, b: { ends: "done" } });
  assert.equal((await firstToSpeak(["a", "b"], s.ask, s.write, never, 15)).model, "a");
  assert.deepEqual([s.heard, s.stopped.includes("b")], [["from a"], true]);
});

test("failures move on at once, and with nobody left it says whether a limit was reached", async () => {
  const s = stage({ a: { after: 1, ends: "failed" }, b: { after: 1, ends: "busy" }, c: { after: 1, ends: "failed" } });
  const began = Date.now();
  assert.deepEqual(await firstToSpeak(["a", "b", "c"], s.ask, s.write, never, 5000), { model: null, outcome: "failed", busy: true });
  assert.ok(Date.now() - began < 1000);
  // The same model listed twice is asked twice, not for ever.
  const twice = stage({ a: { after: 1, ends: "failed" } });
  await firstToSpeak(["a", "a"], twice.ask, twice.write, never, 5000);
  assert.deepEqual(twice.asked, ["a", "a"]);
});

test("models that just failed are asked last, and get another chance later", () => {
  const failed = new Map([["a", 1000], ["b", 5000]]);
  assert.deepEqual(freshFirst(["a", "b", "c"], failed, 10_000, 6000), ["c", "a", "b"]);
  assert.deepEqual(freshFirst(["a", "b", "c"], failed, 10_000, 12_000), ["a", "c", "b"]);
  assert.deepEqual(freshFirst(["a", "b"], new Map(), 10_000), ["a", "b"]);
});

test("the language to answer in follows the question", () => {
  for (const q of ["NTC kasto cha? Arko mahina kati pugcha?", "bank ko share kinne ho?", "Chilime ra Butwal Power ma kun ramro?", "aaja bazar kina ghatyo"]) assert.match(answerIn(q), /Latin letters/, q);
  assert.match(answerIn("मेरो सेयर कस्तो छ"), /Devanagari/);
  for (const q of ["Is Nabil Bank stronger than Everest Bank right now, and why?", "How is Mero Microfinance doing?", "Any news that matters this week?", "What is the 20 day MA of NTC?", "Can I use Mero Share for this?"]) assert.equal(answerIn(q), "the language of the question", q);
});

test("a refused key ends it, and Stop stops everyone", async () => {
  const s = stage({ a: { after: 1, ends: "key" }, b: { after: 1, says: ["b"], ends: "done" } });
  assert.equal((await firstToSpeak(["a", "b"], s.ask, s.write, never, 5000)).outcome, "key");
  assert.deepEqual(s.asked, ["a"]);
  const stop = new AbortController(), t = stage({ a: { ends: "done" }, b: { ends: "done" }, c: { ends: "done" } });
  setTimeout(() => stop.abort(), 15);
  await firstToSpeak(["a", "b", "c"], t.ask, t.write, stop.signal, 10);
  assert.deepEqual([t.asked, [...new Set(t.stopped)].sort()], [["a", "b"], ["a", "b"]]);
});
