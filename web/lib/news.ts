// Nepali market news from the free feeds two newspapers publish for readers: headline, date,
// first sentences and link. Nothing is stored; the server keeps each feed for half an hour.

export type NewsItem = { title: string; url: string; date: string; excerpt: string; paper: string };

const KHABAR = process.env.NEWS_BASE_URL ?? "https://english.onlinekhabar.com";
const HIMALAYAN = process.env.NEWS_BASE_URL ?? "https://thehimalayantimes.com";
const TIMEOUT_MS = 5000;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };
const decode = (s: string) => s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (whole, dec, hex, name) => {
  const code = dec ? Number(dec) : hex ? parseInt(hex, 16) : 0;
  return code ? (code <= 0x10ffff ? String.fromCodePoint(code) : "") : ENTITIES[name] ?? whole;
});
const plain = (s: string) => decode(decode(s.replace(/<!\[CDATA\[|\]\]>/g, "")).replace(/<[^>]*>/g, " ")).replace(/[<>[\]]/g, " ").replace(/\s+/g, " ").trim();

/** Items of an RSS feed, newest first. Anything without a title, a date or an https link is left out. */
export function parseFeed(xml: string, paper: string): NewsItem[] {
  const items: NewsItem[] = [];
  for (const [item] of xml.matchAll(/<item\b[\s\S]*?<\/item>/g)) {
    const field = (tag: string) => plain(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(item)?.[1] ?? "");
    const url = field("link"), when = new Date(field("pubDate"));
    const title = field("title").slice(0, 160);
    if (!title || !/^https:\/\/[^\s()"']+$/.test(url) || Number.isNaN(when.getTime())) continue;
    // About 240 characters, cut at a word.
    const text = field("description").replace(/The post .* appeared first on .*$/, "").trim();
    items.push({ title, url, paper, date: when.toISOString().slice(0, 10), excerpt: text.length > 240 ? `${text.slice(0, 240).replace(/\s\S*$/, "")}…` : text });
  }
  return items.sort((a, b) => b.date.localeCompare(a.date));
}

/** News that can matter to a shareholder, from a general business feed. */
const MARKET = /\b(nepse|shares?|stock|ipo|dividend|bonus|sebon|securities|investors?|banks?|nrb|rastra bank|interest|deposits?|loans?|liquidity|monetary|budget|tax|hydro\w*|electricity|insurance|microfinance|remittance|inflation|imf|economy|gdp|profit)\b/i;

async function feed(url: string, paper: string): Promise<NewsItem[]> {
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; RSS reader)" }, next: { revalidate: 1800 }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseFeed(await response.text(), paper);
}

/** The latest market news, and news naming the given companies. Null if no feed could be read. */
export async function news(companies: { symbol: string; name: string }[], now = Date.now()): Promise<NewsItem[] | null> {
  const search = (q: string) => feed(`${KHABAR}/?s=${encodeURIComponent(q)}&feed=rss2`, "Onlinekhabar");
  const general = [search("nepse"), feed(`${KHABAR}/category/economy/feed`, "Onlinekhabar"), feed(`${HIMALAYAN}/rssFeed/11`, "The Himalayan Times")];
  const about = companies.map(async (c) => {
    const name = c.name.replace(/\b(limited|ltd\.?|company|co\.?)(?=\s|$)/gi, "").replace(/\s+/g, " ").trim();
    // The paper's search also returns loose matches; keep those that name the company.
    return (await search(name)).filter((n) => `${n.title} ${n.excerpt}`.toLowerCase().includes(name.toLowerCase()) || new RegExp(`\\b${c.symbol.replace(/\W/g, "\\$&")}\\b`).test(n.title)).slice(0, 4);
  });
  const read = await Promise.allSettled([...about, ...general]);
  for (const r of read) if (r.status === "rejected") console.error("news feed failed:", r.reason instanceof Error ? r.reason.message : r.reason);
  if (read.every((r) => r.status === "rejected")) return null;
  const month = new Date(now - 30 * 86_400_000).toISOString().slice(0, 10), year = new Date(now - 365 * 86_400_000).toISOString().slice(0, 10);
  const get = (i: number) => { const r = read[i]; return r.status === "fulfilled" ? r.value : []; };
  const own = companies.flatMap((_, i) => get(i)).filter((n) => n.date >= year);
  const market = general.flatMap((_, i) => get(companies.length + i)).filter((n) => n.date >= month && MARKET.test(n.title)).sort((a, b) => b.date.localeCompare(a.date));
  const unique = new Map([...own, ...market].map((n) => [n.url, n]));
  return [...unique.values()].slice(0, own.length + 14);
}
