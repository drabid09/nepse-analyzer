// A small stand-in for the free AI service (an OpenAI-style chat address, as Google's Gemini
// offers) and for the two news feeds, so the assistant can be clicked through without a key.
// It streams in the service's format and plays a part chosen by a word in the question. It says
// nothing about how good the real AI's answers are.
//
//   node e2e/mock-ai.mjs        # listens on http://127.0.0.1:54322
//   AI_BASE_URL=http://127.0.0.1:54322/v1 NEWS_BASE_URL=http://127.0.0.1:54322 AI_API_KEY=test ASSISTANT_CODE=... npx next start
//
// GET /__requests returns the requests received; GET /__open the number of answers being written.

import http from "node:http";

const PORT = Number(process.env.MOCK_AI_PORT ?? 54322);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let requests = [], open = 0;

const today = new Date().toUTCString(), old = new Date(Date.now() - 200 * 86_400_000).toUTCString();
const item = (title, path, date, text) => `<item><title><![CDATA[${title}]]></title><link>https://english.onlinekhabar.com/${path}</link><pubDate>${date}</pubDate><description><![CDATA[<p>${text}</p><p>The post <a href="x">${title}</a> appeared first on OnlineKhabar.</p>]]></description></item>`;
const feed = (...items) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Test</title>${items.join("")}</channel></rss>`;

/** What the AI writes: the question decides the part, the data in the message fills the numbers. */
function play(question, data) {
  const q = question.toLowerCase();
  if (q.includes("strongest")) {
    const best = data.best_in_ai_ranking_that_trade_easily.slice(0, 3);
    const n = data.news.findIndex((x) => x.includes("deposits")) + 1;
    return { text: `**${best[0][0]} ranks first**, from the close of ${data.calls_and_ranking_from_close_of}.\n\n${best.map((r) => `- [${r[0]}](/c/${r[0]}): place ${r[7]}, call **${r[5]}**, Rs ${r[2]}\n`).join("")}\nBanks reported higher deposits [n${n}, 25 Dec]. The top fifth rose 50% of the time in tests.` };
  }
  if (q.includes("invent")) return { text: "It trades at Rs 98,765.43 and rose 77.7% this week." };
  if (q.includes("refuse")) return { text: "", finish: "content_filter" };
  if (q.includes("cut")) return { text: "The first half of an answer", finish: "length" };
  if (q.includes("slowly")) return { text: "word ".repeat(600), delay: 60 };
  if (q.includes("drop")) return { text: "Half of an ", finish: "drop" };
  if (q.includes("hostile")) return { text: '<img src=x onerror="window.hacked=1"> <script>window.hacked=1</script> [click](javascript:window.hacked=1) [away](//evil.example) [ok](/signals)' };
  return { text: `You asked: ${question}` };
}

http.createServer(async (req, res) => {
  const json = (status, body) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
  const fail = (code, message, status) => json(code, [{ error: { code, message, status } }]); // Google wraps its errors in a list
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/__requests") return json(200, requests);
  if (url.pathname === "/__open") return json(200, { open });
  if (url.pathname === "/__clear") { requests = []; return json(200, {}); }
  if (url.searchParams.get("feed") === "rss2" || url.pathname.endsWith("/feed") || url.pathname.startsWith("/rssFeed/")) {
    const q = url.searchParams.get("s");
    res.writeHead(200, { "Content-Type": "application/rss+xml" });
    if (url.pathname.startsWith("/rssFeed/")) return res.end(feed(item("Minister opens a cricket ground", "cricket", today, "Not about the market.")));
    if (q === "nepse") return res.end(feed(item("NEPSE falls 65 points in a month", "nepse-falls", today, "Shares fell &amp; turnover dropped."), item("NEPSE news from long ago", "old", old, "Old.")));
    if (q) return res.end(feed(item("Something unrelated", "unrelated", today, "Nothing here."), item(`${q} announces a dividend`, "dividend", today, `${q} will pay 12.5 per cent.`)));
    return res.end(feed(item("Banks report higher deposits", "deposits", today, "Deposits rose.")));
  }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (url.pathname !== "/v1/chat/completions") return fail(404, "not found", "NOT_FOUND");
  if (!req.headers.authorization?.startsWith("Bearer ")) return fail(400, "Please pass a valid API key", "INVALID_ARGUMENT");
  const body = JSON.parse(raw);
  requests.push(body);
  const roles = body.messages.map((m) => m.role).join();
  if (!body.stream || !/^system,user(,assistant,user)*$/.test(roles)) { console.error("REFUSED:", roles); return fail(400, `bad request: ${roles}`, "INVALID_ARGUMENT"); }
  const [, given, question] = /^DATA [^\n]*:\n([\s\S]*)\n\nQUESTION[^\n]*:\n([\s\S]*)$/.exec(body.messages.at(-1).content);
  if (question.includes("used up") || (question.includes("first model") && body.model === "model-a")) return fail(429, "You exceeded your current quota", "RESOURCE_EXHAUSTED");
  if (question.includes("bad key")) return fail(400, "Please pass a valid API key", "INVALID_ARGUMENT");
  if (question.includes("unknown setting") && body.reasoning_effort) return fail(400, "Unknown name \"reasoning_effort\"", "INVALID_ARGUMENT");
  const part = play(question, JSON.parse(given));

  open++;
  let gone = false;
  res.on("close", () => { gone = true; open--; });
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  if (question.includes("goes silent") && body.model === "model-a") return res.flushHeaders();
  const send = (delta, finish_reason = null) => res.write(`data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", model: body.model, choices: [{ index: 0, delta, finish_reason }] })}\n\n`);
  // Small pieces, so marks and links arrive split.
  for (const t of part.text.match(/[\s\S]{1,7}/g) ?? []) {
    if (gone) return;
    send({ role: "assistant", content: t });
    await sleep(part.delay ?? 3);
  }
  if (part.finish === "drop") return res.destroy();
  send({}, part.finish ?? "stop");
  res.end("data: [DONE]\n\n");
}).listen(PORT, "127.0.0.1", () => console.log(`mock AI on http://127.0.0.1:${PORT}`));
