"use client";

// The assistant's pop-up: the daily brief, and a chat with a free AI about the market
// (docs/ai-assistant.md). The conversation stays in this browser; it is sent only with a
// question, to be answered.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { CallBadge, Change } from "@/components/ui";
import { useWatchlist } from "@/components/watchlist";
import type { Brief } from "@/lib/brief";
import { CHAT_KEY, layout, parseStoredChat, QUESTION_MAX, takeEvents, type Source, type Span, type Turn } from "@/lib/chat";
import { day, pct, price, rupees } from "@/lib/format";
import { companyHref } from "@/lib/symbol";
import { BUILDER, VIEWER } from "@/lib/viewer";

const SEEN_KEY = "nepse-assistant-brief-seen";
const REMINDER = "/daily-reminder.ics";
const store = {
  get(key: string) { try { return window.localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string | null) {
    try { if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value); } catch { /* storage blocked: not kept */ }
  },
};
const post = (path: string, body: unknown, signal?: AbortSignal) =>
  fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });

type Access = "unknown" | "locked" | "open";

export function Assistant({ latest }: { latest: string | null }) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setUnread(latest !== null && store.get(SEEN_KEY) !== latest);
    // The calendar reminder's link opens the brief directly.
    if (new URLSearchParams(window.location.search).has("brief")) setOpen(true);
  }, [latest]);

  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);
  const seen = useCallback((date: string) => {
    store.set(SEEN_KEY, date);
    setUnread(false);
  }, []);

  return (
    <>
      <button ref={button} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="assistant"
        aria-label={open ? "Close the assistant" : unread ? "Open the assistant: a new daily brief is ready" : "Open the assistant"}
        className={`fixed z-40 right-4 bottom-4 sm:right-6 sm:bottom-6 h-14 w-14 rounded-full bg-accent text-white dark:text-black shadow-lg items-center justify-center ${open ? "hidden sm:flex" : "flex"}`}>
        <Icon name={open ? "close" : "chat"} size={26} />
        {unread && !open ? <span aria-hidden className="absolute top-0 right-0 h-4 w-4 rounded-full bg-down border-2 border-bg" /> : null}
      </button>
      {open ? <Panel onClose={close} onBriefSeen={seen} /> : null}
    </>
  );
}

function Panel({ onClose, onBriefSeen }: { onClose: () => void; onBriefSeen: (date: string) => void }) {
  const { list: stocks, mounted } = useWatchlist();
  const [access, setAccess] = useState<Access>("unknown");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const chat = useChat(stocks, () => setAccess("locked"));
  const body = useRef<HTMLDivElement>(null);
  const stocksKey = stocks.join(",");

  // The brief doubles as the check whether this device has entered the code.
  const loadBrief = useCallback(async () => {
    setProblem(null);
    try {
      const response = await post("/api/assistant/brief", { stocks: stocksKey ? stocksKey.split(",") : [] });
      if (response.status === 401) return setAccess("locked");
      setAccess("open");
      const answer = await response.json();
      if (!response.ok) return setProblem(answer.error ?? "Today's brief is not available just now.");
      setBrief(answer.brief);
      onBriefSeen(answer.brief.date);
    } catch {
      setAccess((a) => (a === "unknown" ? "open" : a));
      setProblem("No connection just now, so today's brief could not be read.");
    }
  }, [stocksKey, onBriefSeen]);
  useEffect(() => { if (mounted) void loadBrief(); }, [mounted, loadBrief]);

  // Escape closes it from anywhere on the page, also while the round button still has the focus.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (menu) setMenu(false); else onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menu, onClose]);

  // Keep the newest words in view, unless he has scrolled up to read.
  const pinned = useRef(true);
  useEffect(() => {
    const el = body.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [chat.turns, chat.status, access]);
  const started = chat.turns.length > 0;

  const signOut = async () => {
    setMenu(false);
    chat.clear();
    setBrief(null);
    await fetch("/api/assistant/access", { method: "DELETE" }).catch(() => null);
    setAccess("locked");
  };

  return (
    <section id="assistant" role="dialog" aria-label="Assistant"
      className="fixed z-50 inset-0 sm:inset-auto sm:right-6 sm:bottom-24 sm:w-[410px] sm:h-[min(660px,calc(100dvh-8rem))] flex flex-col bg-card sm:rounded-[22px] sm:border sm:border-line sm:shadow-2xl overflow-hidden">
      <header className="flex items-center justify-between gap-2 border-b border-line pl-5 pr-3 py-3">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight leading-tight">Assistant</h2>
          <p className="text-[12px] text-muted">Only for {VIEWER}</p>
        </div>
        <div className="flex items-center gap-1 relative">
          {access === "open" ? (
            <IconButton label="More" name="more" onClick={() => setMenu((m) => !m)} expanded={menu} />
          ) : null}
          <IconButton label="Close" name="close" onClick={onClose} />
          {menu ? (
            <div className="absolute right-0 top-11 w-64 rounded-2xl border border-line bg-card shadow-xl p-1.5 text-[14px] z-10">
              <a href={REMINDER} onClick={() => setMenu(false)} className="block rounded-xl px-3 py-2.5 hover:bg-soft">
                Add a daily reminder
                <span className="block text-[12px] text-muted leading-snug">Your calendar rings at 17:00, Monday to Friday, with a link to the brief</span>
              </a>
              <button type="button" onClick={() => { chat.clear(); setMenu(false); }} className="block w-full text-left rounded-xl px-3 py-2.5 hover:bg-soft">Clear this chat</button>
              <button type="button" onClick={signOut} className="block w-full text-left rounded-xl px-3 py-2.5 hover:bg-soft">Sign out on this device</button>
            </div>
          ) : null}
        </div>
      </header>

      {access === "locked" ? <Unlock onOpen={loadBrief} /> : (
        <>
          <div ref={body} tabIndex={-1} className="flex-1 overflow-y-auto overscroll-contain px-5 py-4 space-y-4"
            onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }}>
            {brief ? <BriefCard brief={brief} folded={started} hasStocks={stocks.length > 0} onNavigate={onClose} /> : problem ? (
              <p role="status" className="rounded-2xl bg-warn-soft text-warn px-4 py-3 text-[14px]">
                {problem} <button type="button" onClick={loadBrief} className="underline underline-offset-2">Try again</button>
              </p>
            ) : <div aria-hidden className="h-40 rounded-2xl bg-soft animate-pulse motion-reduce:animate-none" />}
            {chat.turns.map((t, i) => <Message key={i} turn={t} onNavigate={onClose} />)}
            <div role="status" className="text-[13px] text-muted">{chat.status ? <Working text={chat.status} /> : null}</div>
            {chat.error ? (
              <p role="alert" className="rounded-2xl bg-down-soft text-down px-4 py-3 text-[14px]">
                {chat.error} {chat.canRetry ? <button type="button" onClick={chat.retry} className="underline underline-offset-2">Try again</button> : null}
              </p>
            ) : null}
            {!started && access === "open" ? <Suggestions onAsk={chat.ask} stocks={stocks} /> : null}
          </div>
          <Composer busy={chat.busy} ready={access === "open"} onAsk={(q) => { pinned.current = true; return chat.ask(q); }} onStop={chat.stop} />
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- the conversation

function useChat(stocks: string[], onLocked: () => void) {
  const path = usePathname();
  // The panel is only ever drawn in the browser, after a click, so storage can be read at once.
  const [turns, setTurns] = useState<Turn[]>(() => parseStoredChat(store.get(CHAT_KEY)));
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const current = useRef<AbortController | null>(null);

  useEffect(() => () => current.current?.abort(), []);
  useEffect(() => {
    if (!busy) store.set(CHAT_KEY, turns.length ? JSON.stringify(turns.slice(-60)) : null);
  }, [turns, busy]);

  const run = async (history: Turn[]) => {
    if (current.current) return;
    const stop = new AbortController();
    current.current = stop;
    setTurns(history);
    setError(null);
    setBusy(true);
    setStatus("Thinking");
    let text = "", sources: Source[] = [], ended = false;
    const show = () => setTurns([...history, { role: "assistant", text, ...(sources.length ? { sources } : {}) }]);
    try {
      const response = await post("/api/assistant", { turns: history.map(({ role, text }) => ({ role, text })), stocks, page: path }, stop.signal);
      if (!response.ok || !response.body) {
        const reason = (await response.json().catch(() => null))?.error;
        if (response.status === 401) onLocked();
        else setError(reason ?? "The assistant did not answer. Please try again in a minute.");
        return;
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        const { events, rest } = takeEvents(buffer + (value ?? "") + (done ? "\n" : ""));
        buffer = rest;
        for (const e of events) {
          if (e.type === "status") setStatus(e.text);
          else if (e.type === "text") { text += e.text; setStatus(null); }
          else if (e.type === "sources") sources = e.items;
          else if (e.type === "error") { setError(e.text); ended = true; }
          else if (e.type === "done") ended = true;
        }
        if (text) show();
        if (done) break;
      }
      if (!ended) setError(text ? "The connection dropped before the answer was finished." : "The connection dropped before an answer came.");
    } catch {
      if (!stop.signal.aborted) setError("No connection just now. Your question is still here.");
    } finally {
      current.current = null;
      setBusy(false);
      setStatus(null);
    }
  };

  const lastQuestion = turns.findLastIndex((t) => t.role === "user");
  return {
    turns, status, error, busy, canRetry: !busy && lastQuestion >= 0,
    ask: (question: string) => { const q = question.trim(); if (q && !current.current) void run([...turns, { role: "user", text: q.slice(0, QUESTION_MAX) }]); },
    retry: () => { void run(turns.slice(0, lastQuestion + 1)); },
    stop: () => current.current?.abort(),
    clear: () => { current.current?.abort(); setTurns([]); setError(null); },
  };
}

function Spans({ spans, onNavigate }: { spans: Span[]; onNavigate: () => void }) {
  return spans.map((s, i) => {
    const text: ReactNode = s.bold ? <strong className="font-semibold">{s.text}</strong> : s.text;
    if (!s.href) return <span key={i}>{text}</span>;
    const style = "text-accent underline underline-offset-2 decoration-1";
    return s.href.startsWith("/")
      ? <Link key={i} href={s.href} prefetch={false} onClick={() => { if (window.innerWidth < 640) onNavigate(); }} className={style}>{text}</Link>
      : <a key={i} href={s.href} target="_blank" rel="noopener noreferrer" className={style}>{text}</a>;
  });
}

function Message({ turn, onNavigate }: { turn: Turn; onNavigate: () => void }) {
  if (turn.role === "user") {
    return <div className="flex justify-end"><p className="max-w-[85%] rounded-[18px] bg-accent-soft px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words"><span className="sr-only">You: </span>{turn.text}</p></div>;
  }
  return (
    <div className="text-[15px] leading-relaxed space-y-2 break-words">
      <span className="sr-only">Assistant: </span>
      {layout(turn.text).map((b, i) => b.kind === "li"
        ? <div key={i} className="flex gap-2.5"><span aria-hidden className="text-muted num shrink-0">{b.marker}</span><div className="min-w-0"><Spans spans={b.spans} onNavigate={onNavigate} /></div></div>
        : <p key={i} className={b.kind === "h" ? "font-semibold pt-1" : ""}><Spans spans={b.spans} onNavigate={onNavigate} /></p>)}
      {turn.sources?.length ? (
        <div className="pt-1 text-[13px] text-muted">
          <p className="font-medium">Sources</p>
          <ul className="mt-1 space-y-1">
            {turn.sources.map((s) => (
              <li key={s.url} className="truncate"><a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent underline underline-offset-2">{s.title}</a></li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Working({ text }: { text: string }) {
  return <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2 w-2 rounded-full bg-accent animate-pulse motion-reduce:animate-none" />{text}…</span>;
}

function Suggestions({ onAsk, stocks }: { onAsk: (q: string) => void; stocks: string[] }) {
  const ideas = ["What looks strongest right now, and why?", stocks.length ? "Go through my stocks one by one" : "Which sectors are doing best?", "What should I stay away from?", "Any news that matters this week?", "How far can I trust the AI ranking?"];
  return (
    <div className="flex flex-wrap gap-2">
      {ideas.map((q) => <button key={q} type="button" onClick={() => onAsk(q)} className="rounded-full border border-line px-3.5 py-2 text-[14px] text-left hover:border-accent hover:text-accent">{q}</button>)}
    </div>
  );
}

function Composer({ busy, ready, onAsk, onStop }: { busy: boolean; ready: boolean; onAsk: (q: string) => void; onStop: () => void }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  // On a computer the box is ready to type in; on a phone that would cover the brief with the keyboard.
  useEffect(() => { if (ready && window.matchMedia("(min-width: 640px)").matches) box.current?.focus(); }, [ready]);
  useEffect(() => {
    const el = box.current;
    if (el) { el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 140)}px`; }
  }, [text]);
  const send = (e?: FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || busy || !ready) return;
    onAsk(text);
    setText("");
  };
  const onKey = (e: KeyboardEvent) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } };
  return (
    <form onSubmit={send} className="border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex items-end gap-2">
        <label htmlFor="assistant-question" className="sr-only">Your question</label>
        <textarea id="assistant-question" ref={box} rows={1} value={text} maxLength={QUESTION_MAX} onChange={(e) => setText(e.target.value)} onKeyDown={onKey}
          placeholder="Ask about a company or the market"
          className="flex-1 resize-none rounded-[22px] border border-line bg-bg px-4 py-2.5 text-[16px] sm:text-[15px] leading-snug outline-none focus:border-accent placeholder:text-faint" />
        {busy
          ? <button type="button" onClick={onStop} aria-label="Stop" className="h-11 w-11 shrink-0 rounded-full bg-soft flex items-center justify-center"><Icon name="stop" size={18} /></button>
          : <button type="submit" disabled={!text.trim() || !ready} aria-label="Send" className="h-11 w-11 shrink-0 rounded-full bg-accent text-white dark:text-black disabled:opacity-40 flex items-center justify-center"><Icon name="send" size={20} /></button>}
      </div>
      <p className="mt-2 text-[11px] text-faint leading-snug">Free AI from Google, which may read what you type: no personal details. It can be wrong. Not financial advice.</p>
    </form>
  );
}

// ---------------------------------------------------------------- the brief

function BriefCard({ brief: b, folded, hasStocks, onNavigate }: { brief: Brief; folded: boolean; hasStocks: boolean; onNavigate: () => void }) {
  const company = (symbol: string) => (
    <Link key={symbol} href={companyHref(symbol)} prefetch={false} onClick={() => { if (window.innerWidth < 640) onNavigate(); }} className="font-semibold hover:text-accent">{symbol}</Link>
  );
  const names = (symbols: string[]) => symbols.slice(0, 6).map((s, i) => <span key={s}>{i ? ", " : ""}{company(s)}</span>);
  const more = (symbols: string[]) => (symbols.length > 6 ? ` and ${symbols.length - 6} more` : "");
  return (
    <details open={!folded} className="rounded-2xl bg-bg border border-line text-[14px] group">
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-4 py-3 flex items-baseline justify-between gap-3">
        <span className="text-[15px] font-semibold">Daily brief</span>
        <span className="text-[12px] text-muted">Close of {day(b.date)}</span>
      </summary>
      <div className="px-4 pb-4 space-y-3 leading-relaxed">
        {b.problems.map((p) => <p key={p} className="rounded-xl bg-warn-soft text-warn px-3 py-2 text-[13px]">{p}</p>)}
        {b.index !== null ? (
          <p>NEPSE {b.indexChange === null ? "closed" : b.indexChange > 0 ? "rose" : b.indexChange < 0 ? "fell" : "was unchanged"} {b.indexChange ? <><Change value={b.indexChange} /> to</> : "at"} <span className="num">{price(b.index)}</span>
            {b.turnover !== null ? <>, with {rupees(b.turnover)} traded</> : null}.{b.up !== null && b.down !== null ? <> {b.up} shares rose and {b.down} fell.</> : null}</p>
        ) : null}
        <div>
          <h3 className="text-[12px] text-muted font-medium mb-1">Your stocks</h3>
          {b.mine.length ? (
            <ul className="divide-y divide-line">
              {b.mine.slice(0, 8).map((r) => (
                <li key={r.symbol} className="py-2">
                  <div className="flex items-center gap-2">
                    {company(r.symbol)}<CallBadge call={r.call ?? "avoid"} dataOk={r.dataOk} />
                    <span className="ml-auto num">{price(r.close)}</span><span className="w-16 text-right"><Change value={r.change} /></span>
                  </div>
                  {r.note ? <p className="text-[13px] text-muted">{r.note}</p> : null}
                </li>
              ))}
            </ul>
          ) : <p className="text-muted">{hasStocks ? "None of your starred companies had a call at this close." : "Tap the star on a company page and it appears here every day."}</p>}
          {b.mine.length > 8 ? <p className="text-[13px] text-muted">{b.mine.length - 8} more with nothing new.</p> : null}
        </div>
        {b.top.length ? (
          <div>
            <h3 className="text-[12px] text-muted font-medium mb-1">First in the AI ranking</h3>
            <p>{b.top.slice(0, 5).map((r, i) => <span key={r.symbol}>{i ? ", " : ""}{company(r.symbol)}</span>)}</p>
            {b.entered.length ? <p className="text-[13px] text-muted">New in the top 10: {names(b.entered)}{more(b.entered)}</p> : null}
          </div>
        ) : null}
        {b.newBuys.length || b.newSells.length ? (
          <div>
            <h3 className="text-[12px] text-muted font-medium mb-1">Calls that changed</h3>
            {b.newBuys.length ? <p>To buy: {names(b.newBuys)}{more(b.newBuys)}</p> : null}
            {b.newSells.length ? <p>To sell: {names(b.newSells)}{more(b.newSells)}</p> : null}
          </div>
        ) : null}
      </div>
    </details>
  );
}

// ---------------------------------------------------------------- the code

function Unlock({ onOpen }: { onOpen: () => Promise<unknown> }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (window.matchMedia("(min-width: 640px)").matches) box.current?.focus(); }, []);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !code.trim()) return;
    setPending(true);
    setError(null);
    try {
      const response = await post("/api/assistant/access", { code });
      if (response.ok) await onOpen();
      else setError((await response.json().catch(() => null))?.error ?? "That did not work. Please try again.");
    } catch {
      setError("No connection just now. Please try again.");
    } finally {
      setPending(false);
    }
  };
  return (
    <form onSubmit={submit} className="flex-1 flex flex-col justify-center px-6 py-8 gap-4">
      <div>
        <h3 className="text-[20px] font-semibold tracking-tight">Hello {VIEWER}</h3>
        <p className="text-[15px] text-muted mt-1 leading-relaxed">Enter the code {BUILDER} gave you. This device will remember it. Questions are answered by a free AI from Google, which may read them to improve its products, so leave out personal and account details.</p>
      </div>
      <div>
        <label htmlFor="assistant-code" className="text-[14px] font-medium">Your code</label>
        <input id="assistant-code" ref={box} type="password" autoComplete="current-password" value={code} onChange={(e) => setCode(e.target.value)} maxLength={200}
          aria-describedby={error ? "assistant-code-error" : undefined} aria-invalid={error !== null}
          className="mt-2 w-full rounded-full border border-line bg-bg px-4 py-2.5 text-[16px] outline-none focus:border-accent" />
      </div>
      {error ? <p id="assistant-code-error" role="alert" className="rounded-2xl bg-down-soft text-down px-4 py-3 text-[14px]">{error}</p> : null}
      <button type="submit" disabled={pending || !code.trim()} className="rounded-full bg-ink text-bg px-6 py-3 text-[15px] font-medium disabled:opacity-60">{pending ? "Checking…" : "Open"}</button>
    </form>
  );
}

// ---------------------------------------------------------------- icons

const PATHS = {
  chat: "M4 5.5h16v11H9.5L5 20v-3.5H4z", close: "M6 6l12 12M18 6L6 18", more: "M5 12h.01M12 12h.01M19 12h.01", send: "M12 19V5M6 11l6-6 6 6", stop: "M7 7h10v10H7z",
};
function Icon({ name, size }: { name: keyof typeof PATHS; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill={name === "stop" ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 1.9} strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[name]} /></svg>
  );
}
function IconButton({ label, name, onClick, expanded }: { label: string; name: keyof typeof PATHS; onClick: () => void; expanded?: boolean }) {
  return <button type="button" aria-label={label} aria-expanded={expanded} onClick={onClick} className="h-10 w-10 rounded-full flex items-center justify-center text-muted hover:bg-soft hover:text-ink"><Icon name={name} size={20} /></button>;
}
