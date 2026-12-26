import assert from "node:assert/strict";
import { test } from "node:test";
import { findCompanies, linkMarks, strayFigures, takeDeltas, understand, type Named } from "./ask.ts";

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
});

test("figures that are not in the data are caught; rounding, lakh and crore are not", () => {
  const given = '{"close":512.5,"change":-1.834,"turnover_lakh":812.4,"cap_crore":6543,"rose":0.5} the top fifth rose 50%';
  assert.deepEqual(strayFigures("Rs 512.50, down 1.83%, about Rs 8.12 crore traded, worth Rs 6,543 crore, rose 50% of the time", given), []);
  assert.deepEqual(strayFigures("Rs 513, down 1.8%", given), []);
  assert.deepEqual(strayFigures("Rs 540.20 and up 12.5%", given), ["Rs 540.20", "12.5%"]);
  assert.deepEqual(strayFigures("Since 2017, 3 of 5 companies, [x](https://a.example/99%25)", given), []);
});
