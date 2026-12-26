// The daily brief: what changed at the last close, for the market, his starred companies and
// the AI ranking. Put together by fixed rules from stored data, so it costs nothing, appears
// at once and cannot misquote a number. Pure, so it is tested (lib/brief.test.ts).

export type BriefRow = {
  symbol: string; close: number | null; change: number | null; call: string | null; callBefore: string | null;
  place: number | null; placeBefore: number | null; ranked: number | null; fifth: number | null; dataOk: boolean;
};
export type BriefInput = {
  date: string; index: number | null; indexChange: number | null; turnover: number | null; up: number | null; down: number | null;
  rows: BriefRow[]; stocks: string[]; problems: string[];
};
export type BriefStock = BriefRow & { note: string | null };
export type Brief = {
  date: string; index: number | null; indexChange: number | null; turnover: number | null; up: number | null; down: number | null;
  mine: BriefStock[]; missing: string[]; top: BriefRow[]; entered: string[]; newBuys: string[]; newSells: string[]; problems: string[];
};

export const TOP = 10;
const word = (call: string | null) => (call === "avoid" || call === null ? "no call" : call);

/** What is worth saying about one of his companies today, most important first, or null. */
export function noteFor(r: BriefRow): string | null {
  if (!r.dataOk) return "Data check failed today, so there is no call";
  if (r.callBefore !== null && word(r.call) !== word(r.callBefore)) return `Call changed from ${word(r.callBefore)} to ${word(r.call)}`;
  if (r.place !== null && r.placeBefore !== null && r.ranked) {
    const moved = r.placeBefore - r.place;
    if (Math.abs(moved) >= r.ranked * 0.15) return `${moved > 0 ? "Up" : "Down"} ${Math.abs(moved)} places in the AI ranking, to ${r.place} of ${r.ranked}`;
  }
  if (r.change !== null && Math.abs(r.change) >= 4) return "A large move for one day";
  return null;
}

export function composeBrief(input: BriefInput): Brief {
  const { rows, stocks, ...rest } = input;
  const bySymbol = new Map(rows.map((r) => [r.symbol, r]));
  const mine = stocks.map((s) => bySymbol.get(s)).filter((r): r is BriefRow => Boolean(r)).map((r) => ({ ...r, note: noteFor(r) }));
  // Those with something to say first; otherwise his own order.
  mine.sort((a, b) => Number(b.note !== null) - Number(a.note !== null));
  const top = rows.filter((r) => r.place !== null && r.place <= TOP).sort((a, b) => a.place! - b.place!);
  const compared = rows.some((r) => r.placeBefore !== null);
  const turned = (call: string) => rows.filter((r) => r.dataOk && r.call === call && r.callBefore !== null && r.callBefore !== call).map((r) => r.symbol).sort();
  return {
    ...rest, mine, missing: stocks.filter((s) => !bySymbol.has(s)), top,
    entered: compared ? top.filter((r) => r.placeBefore === null || r.placeBefore > TOP).map((r) => r.symbol) : [],
    newBuys: turned("buy"), newSells: turned("sell"),
  };
}
