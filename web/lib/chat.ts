// The assistant's conversation: what the browser may send, what it keeps, what the server
// streams back, and how an answer is laid out. Pure, so it is tested (lib/chat.test.ts).

import { normalizeSymbol } from "./symbol.ts";
import { WATCHLIST_MAX } from "./watchlist.ts";

export type Source = { title: string; url: string };
export type Turn = { role: "user" | "assistant"; text: string; sources?: Source[] };
/** One line of the streamed answer. */
export type ChatEvent =
  | { type: "status"; text: string }
  | { type: "text"; text: string }
  | { type: "sources"; items: Source[] }
  | { type: "error"; text: string }
  | { type: "done" };

export const QUESTION_MAX = 2000;
export const TURNS_SENT = 20;
const ANSWER_MAX = 8000;
export const CHAT_KEY = "nepse-assistant-chat-v1";
const TURNS_KEPT = 60;

export type ChatRequest = { turns: { role: "user" | "assistant"; text: string }[]; stocks: string[]; page: string | null };

/** Checks what the browser sent. Turns alternate and start and end with a question. */
export function parseChatRequest(body: unknown): ChatRequest | null {
  const b = body as { turns?: unknown; stocks?: unknown; page?: unknown } | null;
  if (!b || !Array.isArray(b.turns)) return null;
  const turns: ChatRequest["turns"] = [];
  for (const t of b.turns.slice(-TURNS_SENT) as { role?: unknown; text?: unknown }[]) {
    if (!t || (t.role !== "user" && t.role !== "assistant") || typeof t.text !== "string") return null;
    const text = t.text.trim().slice(0, t.role === "user" ? QUESTION_MAX : ANSWER_MAX);
    if (!text) continue;
    // A question whose answer never arrived is followed by another question: keep the newer one.
    if (turns.at(-1)?.role === t.role) turns.pop();
    turns.push({ role: t.role, text });
  }
  while (turns[0]?.role === "assistant") turns.shift();
  if (turns.at(-1)?.role !== "user") return null;
  return { turns, stocks: parseStocks(b.stocks), page: parsePage(b.page) };
}

export function parseStocks(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const symbols = value.map(normalizeSymbol).filter((s): s is string => s !== null);
  return [...new Set(symbols)].slice(0, WATCHLIST_MAX);
}

const PAGES: Record<string, string> = { "/": "Market", "/signals": "Signals", "/track-record": "Track record", "/health": "Data health", "/guide": "Guide", "/feedback": "Feedback" };

/** The page he is on, in words; only pages this site has. */
export function parsePage(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (Object.hasOwn(PAGES, value)) return `the ${PAGES[value]} page`;
  const symbol = value.startsWith("/c/") ? safeDecode(value.slice(3)) : null;
  return symbol ? `the company page of ${symbol}` : null;
}
function safeDecode(segment: string): string | null {
  try {
    return normalizeSymbol(decodeURIComponent(segment));
  } catch {
    return null;
  }
}

/** Reads a stored conversation defensively: anything malformed becomes an empty one. */
export function parseStoredChat(raw: string | null): Turn[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter((t) => t && (t.role === "user" || t.role === "assistant") && typeof t.text === "string" && t.text)
      .slice(-TURNS_KEPT).map((t) => ({ role: t.role, text: t.text, ...(Array.isArray(t.sources) ? { sources: cleanSources(t.sources) } : {}) }));
  } catch {
    return [];
  }
}

export function cleanSources(items: unknown[]): Source[] {
  const out = new Map<string, Source>();
  for (const s of items as { title?: unknown; url?: unknown }[]) {
    if (typeof s?.url !== "string" || !s.url.startsWith("https://") || out.has(s.url)) continue;
    out.set(s.url, { url: s.url, title: typeof s.title === "string" && s.title.trim() ? s.title.trim().slice(0, 160) : new URL(s.url).hostname });
  }
  return [...out.values()].slice(0, 8);
}

/** Splits a stream of text into complete lines; the unfinished end is handed back. */
export function takeEvents(buffer: string): { events: ChatEvent[]; rest: string } {
  const lines = buffer.split("\n");
  const rest = lines.pop() ?? "";
  const events: ChatEvent[] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line) as ChatEvent);
    } catch {
      // a damaged line is skipped; the rest of the answer still shows
    }
  }
  return { events, rest };
}

// ---------------------------------------------------------------- layout of an answer

export type Span = { text: string; bold?: boolean; href?: string };
export type Block = { kind: "p" | "h" | "li"; marker?: string; spans: Span[] };

/** Links go to this site's own pages or to https addresses, never anywhere else (javascript:, data:, //host). */
export function safeHref(href: string): string | null {
  if (/^\/(?![/\\])/.test(href)) return href;
  return /^https:\/\/[^\s]+$/.test(href) ? href : null;
}

function spans(line: string): Span[] {
  const out: Span[] = [];
  const pattern = /\[([^\]\n]+)\]\(([^()\s]+)\)|\*\*([^*\n]+)\*\*|(?<![*\w])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![*\w])/g;
  let at = 0;
  for (const m of line.matchAll(pattern)) {
    if (m.index > at) out.push({ text: line.slice(at, m.index) });
    if (m[3] !== undefined) {
      // A link may sit inside bold text: **[NABIL](/c/NABIL)**
      out.push(...spans(m[3]).map((s) => ({ ...s, bold: true })));
    } else if (m[4] !== undefined) {
      out.push(...spans(m[4])); // *slanted* text is shown plain, without its stars
    } else {
      const href = safeHref(m[2]);
      const bold = /^\*\*(.+)\*\*$/.exec(m[1]);
      out.push({ text: bold ? bold[1] : m[1], ...(bold ? { bold: true } : {}), ...(href ? { href } : {}) });
    }
    at = m.index + m[0].length;
  }
  if (at < line.length) out.push({ text: line.slice(at) });
  return out;
}

/** The small part of Markdown the assistant is asked to use: paragraphs, headings, lists, bold, links. */
export function layout(text: string): Block[] {
  const blocks: Block[] = [];
  let open = false;
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) { open = false; continue; }
    const heading = /^#{1,6}\s+(.*)$/.exec(line);
    const item = /^(?:[-*•]|(\d{1,2})[.)])\s+(.*)$/.exec(line);
    if (heading) blocks.push({ kind: "h", spans: spans(heading[1]) });
    else if (item) blocks.push({ kind: "li", marker: item[1] ? `${item[1]}.` : "•", spans: spans(item[2]) });
    else if (open && blocks.at(-1)?.kind === "p") blocks.at(-1)!.spans.push({ text: " " }, ...spans(line));
    else blocks.push({ kind: "p", spans: spans(line) });
    open = !heading && !item;
  }
  return blocks;
}
