// The parts of answering a question that need no network: which companies and topics it is
// about, reading the AI's stream, news marks, and checking the figures in an answer. The free
// AI allows few requests a day, so the site looks everything up itself and sends one request
// per question. Pure, so it is tested (lib/ask.test.ts).

import type { Source } from "./chat.ts";

// ---------------------------------------------------------------- what is asked

export type Named = { symbol: string; name: string; sector: string };
export type Topics = { companies: string[]; sectors: string[]; mine: boolean; history: boolean; record: boolean };

/** Symbols that are also everyday English or Nepali words: only taken as a company in capitals. */
const WORD_SYMBOLS = new Set("ail axis bbc city clip hama hath hei men mega mero nil pure rara sail seti sewa shine sona".split(" "));
/** Words in company names that say nothing about which company it is. */
const GENERIC = new Set("bank bikas bittiya bittya capital commercial company corporation cooperative development electric energy finance financial fund general group hydro hydroelectric hydropower india insurance international investment jalavidhyut jalvidhyut khola laghubitta life limited merchant micro microfinance mutual national nepal power private promoter public reinsurance sanstha savings scheme securities share urja and the for with".split(" "));
/** Everyday words that are also in a company's name ("trust" is not Citizen Investment Trust). */
const EVERYDAY = new Set("agricultural banking best cable cement central citizen city construction corporate eastern engineering excel first forest forward global green hotel hotels industry infrastructure liberty line media middle mountain oriental panel partner premier prime progressive pure reliable republic ridge river salt shine small standard star super support synergy three tourism tower trade trading trust union unique united universal upper valley vision".split(" "));
/** What people call a company when its registered name is another. */
const KNOWN_AS: Record<string, string> = { telecom: "NTC" };
const MAX_COMPANIES = 4;

const words = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** Companies named in a text, in the order they appear: by the start of the name, by symbol, or by a telling word. */
export function findCompanies(text: string, all: readonly Named[]): string[] {
  const tokens = text.match(/[A-Za-z0-9]+(?:\/[0-9]+)?/g) ?? [], asked = tokens.map((t) => t.toLowerCase());
  const shouting = !/[a-z]/.test(text) && tokens.length > 1; // ALL CAPS says nothing about symbols
  const names = all.map((c) => ({ symbol: c.symbol, words: words(c.name) }));
  const said = new Set(asked);
  /** The company most of whose name was said; among equals the shortest name. */
  const closest = (list: typeof names) => [...list].sort((a, b) => b.words.filter((w) => said.has(w)).length - a.words.filter((w) => said.has(w)).length
    || a.words.length - b.words.length || a.symbol.length - b.symbol.length)[0].symbol;
  const found = new Map<string, number>(), taken = new Set<number>();
  const add = (symbol: string, at: number) => { if (!found.has(symbol)) found.set(symbol, at); };

  asked.forEach((w, i) => {
    // "everest bank", "nepal life", "upper tamakoshi"
    const called = ["best", "first", "life"].includes(w) ? [] : names.filter((n) => n.words.length > 1 && n.words[0] === w && n.words[1] === asked[i + 1]);
    if (called.length) { add(closest(called), i); taken.add(i).add(i + 1); }
  });
  const symbols = new Set(all.map((c) => c.symbol));
  tokens.forEach((t, i) => {
    const symbol = t.toUpperCase();
    if (!taken.has(i) && symbols.has(symbol) && ((t === symbol && !shouting) || !WORD_SYMBOLS.has(asked[i]))) { add(symbol, i); taken.add(i); }
  });
  asked.forEach((w, i) => {
    if (symbols.has(KNOWN_AS[w])) return add(KNOWN_AS[w], i);
    if (taken.has(i) || w.length < 4 || GENERIC.has(w) || EVERYDAY.has(w)) return;
    const telling = names.filter((n) => n.words.includes(w));
    if (telling.length && telling.length <= 5 && !telling.some((n) => found.has(n.symbol))) add(closest(telling), i);
  });
  return [...found].sort((a, b) => a[1] - b[1]).slice(0, MAX_COMPANIES).map(([symbol]) => symbol);
}

const SECTOR_WORDS: [RegExp, RegExp][] = [
  [/\bcommercial banks?\b|\bbanks\b|\bbanking\b|बैंक/i, /commercial bank/i], [/\bhydro|\bjalvidhyut|हाइड्रो|जलविद्युत/i, /hydro/i], [/\bmicro ?finance|\blaghubitta|लघुवित्त/i, /micro ?finance/i],
  [/\blife insurance|जीवन बीमा/i, /^life/i], [/\binsurance|बीमा/i, /insurance/i], [/\bdevelopment banks?\b|विकास बैंक/i, /development bank/i], [/\bhotels?\b|\btourism|होटल/i, /hotel/i],
  [/\bfinance compan|फाइनान्स/i, /^finance/i], [/\bmanufactur|उत्पादन/i, /manufactur/i], [/\binvestment compan/i, /investment/i], [/\btrading compan/i, /trading/i],
];

export function understand(question: string, earlier: string, all: readonly Named[]): Topics {
  const sectors = [...new Set(all.map((c) => c.sector))];
  const wanted = SECTOR_WORDS.filter(([said]) => said.test(question)).flatMap(([, is]) => sectors.filter((s) => is.test(s)));
  const mine = /\b(my|mine|i (own|hold|have)|star(red)?|watch ?list|portfolio|mero|mera)\b|मेरो|मेरा/i.test(question);
  let companies = findCompanies(question, all);
  // "Why is that?" is about the companies of the answer before it.
  if (!companies.length && !wanted.length && !mine) {
    companies = [...new Set([...earlier.matchAll(/\]\(\/c\/([^)\s]+)\)/g)].map((m) => decodeURIComponent(m[1]).toUpperCase()))].filter((s) => all.some((c) => c.symbol === s)).slice(0, 3);
  }
  return {
    companies, sectors: [...new Set(wanted)].slice(0, 2), mine,
    history: /\b(histor|years?|since|long.?term|past|ever|crash|20[012]\d)|वर्ष|इतिहास/i.test(question),
    record: /\b(trust|accura|reliab|track record|how (good|far|often|sure)|right(?! now)|wrong|prove|tested?|believe|edge)\b|भरोसा/i.test(question),
  };
}

/** Words that show a question is Nepali in Latin letters. Not "mero": it is also a company and an app. */
const NEPALI = /\b(ch?ha|ch?haina|kasto|kati|kun|kina|kaha|kahile|ramro|kinn[aeu]|bechn[aeu]|garn[aeu]|hola|hunch?ha|hun[dn]aina|thiyo|bhayo|bhane(ko)?|a[ih]ile|arko|mahina|aaja|bholi|hijo|malai|tapai|paisa|lagani|nafa|pugch?ha|badhch?ha|ghatch?ha|dekhinch?ha)\b/i;

/** The language to answer in, spelled out: the lighter model answers Nepali questions in English otherwise. */
export function answerIn(question: string): string {
  if (/[\u0900-\u097f]/.test(question)) return "Nepali in Devanagari";
  return NEPALI.test(question) ? "Nepali in Latin letters, as he writes it" : "the language of the question";
}

// ---------------------------------------------------------------- the AI's stream

export type Delta = { text: string; finish: string | null; failed: boolean };

/** Reads complete "data:" lines of a chat-completions stream; the unfinished end is handed back. */
export function takeDeltas(buffer: string): Delta & { rest: string } {
  const lines = buffer.split(/\r?\n/);
  const rest = lines.pop() ?? "";
  let text = "", finish: string | null = null, failed = false;
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    const body = line.slice(5).trim();
    if (!body || body === "[DONE]") continue;
    try {
      const chunk = JSON.parse(body);
      if (chunk.error) failed = true;
      const choice = chunk.choices?.[0];
      if (typeof choice?.delta?.content === "string") text += choice.delta.content;
      if (typeof choice?.finish_reason === "string") finish = choice.finish_reason;
    } catch {
      failed = true;
    }
  }
  return { text, finish, failed, rest };
}

export type Outcome = "done" | "cut" | "declined" | "dropped" | "busy" | "key" | "failed";
type Ask = (model: string, write: (text: string) => void, signal: AbortSignal) => Promise<Outcome>;

/**
 * Asks the models in order and passes on the words of the first one to speak. The next is asked when
 * one fails, and also when nobody has said a word for `patience` ms: the free service is at times
 * overloaded and simply silent. A slow model is not given up on, so whoever is first still answers.
 */
export function firstToSpeak(models: readonly string[], ask: Ask, write: (text: string) => void, signal: AbortSignal, patience: number): Promise<{ model: string | null; outcome: Outcome; busy: boolean }> {
  return new Promise((resolve) => {
    const asked: AbortController[] = [];
    let speaker: number | null = null, waiting = 0, busy = false, timer: ReturnType<typeof setTimeout> | undefined;
    const stopAllBut = (i: number | null) => { clearTimeout(timer); asked.forEach((stop, j) => { if (j !== i) stop.abort(); }); };
    const finish = (i: number | null, outcome: Outcome) => { stopAllBut(null); resolve({ model: i === null ? null : models[i], outcome, busy }); };
    const next = () => {
      clearTimeout(timer);
      const i = asked.length, stop = new AbortController();
      if (i >= models.length) return;
      asked.push(stop);
      waiting++;
      timer = setTimeout(next, patience);
      void ask(models[i], (text) => {
        if (speaker === null) { speaker = i; stopAllBut(i); }
        if (speaker === i) write(text);
      }, AbortSignal.any([signal, stop.signal])).then((outcome) => {
        waiting--;
        if (speaker !== null && speaker !== i) return;
        busy ||= outcome === "busy";
        if (signal.aborted || (outcome !== "busy" && outcome !== "failed")) finish(i, outcome);
        else if (asked.length < models.length) next();
        else if (!waiting) finish(null, outcome);
      });
    };
    next();
  });
}

/** The models in the order to ask them: those that failed or were too slow within `rest` ms come last. */
export function freshFirst(models: readonly string[], failedAt: ReadonlyMap<string, number>, rest: number, now = Date.now()): string[] {
  const tired = (m: string) => now - (failedAt.get(m) ?? -Infinity) < rest;
  return [...models.filter((m) => !tired(m)), ...models.filter(tired)];
}

/** Turns the AI's news marks, [n3], [n1, n4] or [n3, 25 Dec], into links; an unfinished mark at the end waits for more text. */
export function linkMarks(buffer: string, news: readonly Source[], last = false): { text: string; rest: string; used: Source[] } {
  const open = last ? null : /(?:\s?\[(?:n(?:\d[^[\]\n]{0,40})?)?|\s)$/.exec(buffer);
  const ready = open ? buffer.slice(0, open.index) : buffer;
  const used: Source[] = [];
  const text = ready.replace(/\s?\[(n\d[^[\]\n]{0,40})\]/g, (_, mark: string) => {
    const cited = [...mark.matchAll(/\bn(\d+)\b/g)].map((m) => news[Number(m[1]) - 1]).filter(Boolean);
    const words = mark.split(/[,;|]/).map((w) => w.replace(/\bn\d+\b/g, "").trim()).filter(Boolean).join(", "); // often the date
    used.push(...cited);
    return (words ? ` (${words})` : "") + cited.map((s) => ` ([source](${s.url}))`).join("");
  });
  return { text, rest: open ? buffer.slice(open.index) : "", used };
}

// ---------------------------------------------------------------- checking the figures

const numbers = (text: string) => [...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map((m) => Number(m[0].replace(/,/g, ""))).filter(Number.isFinite);

/**
 * Prices and percentages in an answer that are nowhere in the data it was given, allowing for
 * rounding and for lakh and crore. A free model misquotes now and then; this catches it.
 * `given` is the data itself, not its compact text: there [287,1.23] would read as one number.
 */
export function strayFigures(answer: string, given: object): string[] {
  const known = numbers(JSON.stringify(given, null, 1));
  const matches = (n: number, places: number) => known.some((k) => [k, k / 100, k * 100, k / 1e5, k / 1e7].some((v) => Math.abs(v - n) <= Math.max(0.5 * 10 ** -places + 1e-9, v * 0.001)));
  const stray: string[] = [];
  for (const m of answer.replace(/\]\([^)]*\)/g, "]").matchAll(/(?:Rs\.?|रु\.?|NPR)\s?(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s?%/gi)) {
    const raw = (m[1] ?? m[2]).replace(/,$/, ""), n = Number(raw.replace(/,/g, ""));
    if (n >= 1 && !matches(n, raw.split(".")[1]?.length ?? 0) && !stray.includes(m[0].trim())) stray.push(m[0].trim());
  }
  return stray;
}
