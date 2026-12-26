// A small stand-in for the Claude API, so the assistant can be clicked through without an API
// key or any cost. It streams events in the API's format, refuses requests the real API would
// refuse, and plays a part chosen by a word in the question. It says nothing about how good
// Claude's own answers are.
//
//   node e2e/mock-claude.mjs        # listens on http://127.0.0.1:54322
//   ANTHROPIC_BASE_URL=http://127.0.0.1:54322 ANTHROPIC_API_KEY=test ASSISTANT_CODE=... npx next start
//
// GET /__requests returns the requests received; GET /__open the number of answers being written.

import http from "node:http";

const PORT = Number(process.env.MOCK_CLAUDE_PORT ?? 54322);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let requests = [], open = 0;

/** What the real API answers with HTTP 400 for this model and these features. */
function invalid(body, headers) {
  if (body.model !== "claude-opus-5-6") return "unexpected model";
  if (!body.stream || !body.max_tokens) return "stream and max_tokens expected";
  for (const k of ["temperature", "top_p", "top_k"]) if (k in body) return `${k} is not supported on this model`;
  if (body.thinking && body.thinking.type !== "adaptive") return "thinking cannot be turned off on this model";
  if (body.tool_choice && body.tool_choice.type !== "auto") return "forced tool_choice is not supported on this model";
  if (body.fallbacks && !(headers["anthropic-beta"] ?? "").includes("server-side-fallback-2026-07-01")) return "fallbacks: Extra inputs are not permitted";
  const m = body.messages;
  if (m[0].role !== "user") return "first message must use the user role";
  for (let i = 1; i < m.length; i++) {
    if (m[i].role === "system" && (m[i - 1].role !== "user" || (m[i + 1] && m[i + 1].role !== "assistant"))) return "misplaced system message";
    if (m[i].role === m[i - 1].role && m[i].role !== "user") return "roles must alternate";
    const calls = Array.isArray(m[i - 1].content) ? m[i - 1].content.filter((b) => b.type === "tool_use").map((b) => b.id) : [];
    const answers = Array.isArray(m[i].content) ? m[i].content.filter((b) => b.type === "tool_result").map((b) => b.tool_use_id) : [];
    if (calls.some((id) => !answers.includes(id))) return "tool_use without tool_result";
  }
  const marks = JSON.stringify([body.system, body.tools, body.messages]).split('"cache_control"').length - 1 + (body.cache_control ? 1 : 0);
  if (marks > 4) return "at most 4 cache_control blocks";
  if (m.at(-1).role === "assistant") return "this model does not support assistant message prefill";
  return null;
}

const text = (t, citations) => ({ type: "text", text: t, citations });
const use = (name, input) => ({ type: "tool_use", id: `toolu_${Math.random().toString(36).slice(2)}`, name, input });
const cite = (url, title) => ({ type: "web_search_result_location", url, title, cited_text: "…", encrypted_index: "x" });

/** The next reply: the question decides the part, the tool results so far decide the step. */
function play(question, results, step) {
  const q = question.toLowerCase();
  if (q.includes("strongest")) {
    if (!results.length) return { blocks: [{ type: "thinking" }, use("screen", { order: "ai_best", limit: 3, min_turnover_lakh: 50 })], stop: "tool_use" };
    const { companies, close_of } = JSON.parse(results[0].text);
    return { blocks: [
      { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "NEPSE news" } },
      { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: [] },
      text(`**${companies[0].symbol} ranks first**, from the close of ${close_of}.\n\n`),
      ...companies.map((c) => text(`- [${c.symbol}](/c/${c.symbol}): place ${c.ai_place}, call **${c.call}**, Rs ${c.close}\n`)),
      text("\nBanks reported higher deposits this month.", [cite("https://www.sharesansar.com/newsdetail/example", "Banks report higher deposits")]),
      text(" The top fifth rose 50% of the time in tests."),
    ], stop: "end_turn" };
  }
  if (q.includes("every tool")) {
    if (!results.length) return { blocks: [use("market_overview", {}), use("company", { symbol: "nabil" }), use("price_history", { symbol: "NABIL", years: 2 }), use("track_record", {}), use("screen", { order: "score_best", sector: "hydro" })], stop: "tool_use" };
    return { blocks: [text(`Read ${results.length} results, ${results.filter((r) => r.error).length} failed.`)], stop: "end_turn" };
  }
  if (q.includes("wrong symbol")) {
    if (!results.length) return { blocks: [use("company", { symbol: "NABIIL" }), use("screen", { order: "sideways" })], stop: "tool_use" };
    return { blocks: [text(results.map((r) => `${r.error ? "refused" : "ok"}: ${r.text.slice(0, 120).replace(/\s+/g, " ")}`).join("\n\n"))], stop: "end_turn" };
  }
  if (q.includes("forever")) return { blocks: [use("track_record", {})], stop: "tool_use" };
  if (q.includes("refuse")) return { blocks: [], stop: "refusal" };
  if (q.includes("cut")) return { blocks: [text("The first half of an answer")], stop: "max_tokens" };
  if (q.includes("slowly")) return { blocks: [text("word ".repeat(400))], stop: "end_turn", delay: 60 };
  if (q.includes("drop")) return { blocks: [text("Half of an ")], stop: "drop" };
  if (q.includes("hostile")) return { blocks: [text('<img src=x onerror="window.hacked=1"> <script>window.hacked=1</script> [click](javascript:window.hacked=1) [away](//evil.example) [ok](/signals)')], stop: "end_turn" };
  return { blocks: [text(`You asked: ${question}`)], stop: "end_turn" };
}

http.createServer(async (req, res) => {
  const json = (status, body) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
  const fail = (status, type, message) => json(status, { type: "error", error: { type, message } });
  if (req.url === "/__requests") return json(200, requests);
  if (req.url === "/__open") return json(200, { open });
  if (req.url === "/__clear") { requests = []; return json(200, {}); }
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (!req.url.startsWith("/v1/messages")) return fail(404, "not_found_error", "not found");
  if (!req.headers["x-api-key"] && !req.headers.authorization) return fail(401, "authentication_error", "no API key");
  const body = JSON.parse(raw);
  requests.push(body);
  const problem = invalid(body, req.headers);
  if (problem) { console.error("REFUSED:", problem); return fail(400, "invalid_request_error", problem); }
  // The latest question, and the tool results that came after it.
  const at = body.messages.findLastIndex((m) => m.role === "user" && typeof m.content === "string");
  const question = body.messages[at].content;
  const results = body.messages.slice(at).flatMap((m) => (m.role === "user" && Array.isArray(m.content) ? m.content : []))
    .filter((b) => b.type === "tool_result").map((b) => ({ error: Boolean(b.is_error), text: typeof b.content === "string" ? b.content : b.content.map((c) => c.text).join("") }));
  if (question.includes("too many")) return fail(429, "rate_limit_error", "rate limited");
  if (question.includes("no credit")) return fail(400, "invalid_request_error", "Your credit balance is too low to access the Anthropic API.");
  const part = play(question, results);

  open++;
  let gone = false;
  res.on("close", () => { gone = true; open--; });
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  const usage = { input_tokens: 900, output_tokens: 1, cache_read_input_tokens: 3000, cache_creation_input_tokens: 0 };
  send("message_start", { message: { id: "msg_test", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage } });
  for (const [index, b] of part.blocks.entries()) {
    const start = { text: { type: "text", text: "" }, thinking: { type: "thinking", thinking: "", signature: "" }, tool_use: { ...b, input: {} }, server_tool_use: { ...b, input: {} } }[b.type] ?? b;
    send("content_block_start", { index, content_block: start });
    const deltas = b.type === "text" ? [...(b.text.match(/.{1,12}/gs) ?? []).map((t) => ({ type: "text_delta", text: t })), ...(b.citations ?? []).map((citation) => ({ type: "citations_delta", citation }))]
      : b.type === "thinking" ? [{ type: "signature_delta", signature: "sig" }]
      : b.input ? (JSON.stringify(b.input).match(/.{1,9}/gs) ?? []).map((partial_json) => ({ type: "input_json_delta", partial_json })) : [];
    for (const delta of deltas) {
      if (gone) return;
      send("content_block_delta", { index, delta });
      await sleep(part.delay ?? 4);
    }
    send("content_block_stop", { index });
  }
  if (part.stop === "drop") return res.destroy();
  send("message_delta", { delta: { stop_reason: part.stop, stop_sequence: null }, usage: { output_tokens: 120, ...(question.includes("strongest") && results.length ? { server_tool_use: { web_search_requests: 1, web_fetch_requests: 0 } } : {}) } });
  send("message_stop", {});
  res.end();
}).listen(PORT, "127.0.0.1", () => console.log(`mock Claude on http://127.0.0.1:${PORT}`));
