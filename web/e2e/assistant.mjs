// Click-through tests for the assistant, against a production build, the mock database and the
// mock Claude API. They check the site's side only (access, brief, look-ups, streaming, failures,
// safety of what is shown), not how good Claude's own answers are.
//
//   node e2e/mock-postgrest.mjs & node e2e/mock-claude.mjs &
//   export SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=sb_publishable_test
//   export ANTHROPIC_BASE_URL=http://127.0.0.1:54322 ANTHROPIC_API_KEY=test ASSISTANT_CODE="test code for the mock"
//   npm run build && (npx next start -p 3100 & npx next start -p 3102 &)
//   node e2e/assistant.mjs
//
// Two servers, because each allows eight questions a minute and the tests ask more.

import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const SECOND = process.env.SECOND_URL ?? "http://127.0.0.1:3102";
const CLAUDE = process.env.MOCK_CLAUDE_URL ?? "http://127.0.0.1:54322";
const CODE = process.env.ASSISTANT_CODE ?? "test code for the mock";
const SHOTS = process.env.SHOTS; // a folder for screenshots, if wanted
let failures = 0, passed = 0;
const check = (name, ok, detail = "") => { ok ? passed++ : failures++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? `  (${detail})` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const claude = (path) => fetch(CLAUDE + path).then((r) => r.json());

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await context.newPage();
page.setDefaultTimeout(8000);
const problems = [];
// A refused request is logged by the browser itself; those are expected here and checked one by one.
page.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/Failed to load resource/.test(m.text())) problems.push(m.text()); });
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));

const panel = page.getByRole("dialog", { name: "Assistant" });
const box = panel.getByLabel("Your question");
const shot = async (name, p = page) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }); };
const settled = () => panel.getByRole("button", { name: "Send" }).waitFor();
/** A request made by the page itself, so with its pass: test tools do not send secure cookies over plain http. */
const fromPage = (path, body) => page.evaluate(async ([path, body]) => (await fetch(path, { method: "POST", body })).status, [path, body]);
const ask = async (q) => { await box.fill(q); await box.press("Enter"); };
const askAndWait = async (q) => { await ask(q); await sleep(150); await settled(); return panel.innerText(); };

// ---------------------------------------------------------------- the door
await page.goto(`${BASE}/c/NABIL`, { waitUntil: "load" });
await page.getByRole("button", { name: /your stocks/i }).first().click();
await page.goto(`${BASE}/signals`, { waitUntil: "load" });
await page.getByRole("button", { name: /new daily brief is ready/ }).click();
await panel.getByLabel("Your code").fill("not the right code");
await panel.getByRole("button", { name: "Open", exact: true }).click();
await panel.getByRole("alert").waitFor();
check("a wrong code is refused", /not right/.test(await panel.getByRole("alert").innerText()));
check("nothing is shown before the code", !/Daily brief/.test(await panel.innerText()));
await shot("1-code");
await panel.getByLabel("Your code").fill(CODE);
await panel.getByRole("button", { name: "Open", exact: true }).click();
await panel.getByText("Daily brief").waitFor();

// ---------------------------------------------------------------- the brief
{
  const text = await panel.innerText();
  check("the brief gives the index move against the day before", /NEPSE rose \+?0\.09% to 2,623\.56/.test(text.replace(/\s+/g, " ")), text.replace(/\s+/g, " ").slice(0, 200));
  check("the brief lists his starred company and what changed", /NABIL/.test(text) && /Call changed from hold to/.test(text), text.slice(0, 500));
  check("the brief lists the ranking and newcomers", /First in the AI ranking/i.test(text) && /New in the top 10: NABIL/.test(text));
  const cookies = await context.cookies();
  const pass = cookies.find((c) => c.name === "nepse-assistant");
  check("the pass is out of reach of scripts and other sites", Boolean(pass?.httpOnly && pass.sameSite === "Strict" && pass.secure && pass.path === "/api/assistant" && !pass.value.includes("test")), JSON.stringify(pass));
  await shot("2-brief");
}

// ---------------------------------------------------------------- a question from start to finish
await claude("/__clear");
await panel.getByRole("button", { name: /What looks strongest/ }).click();
await panel.getByText("Sources").waitFor();
{
  const text = await panel.innerText();
  check("an answer uses the looked-up numbers and shows its sources", /NABIL ranks first/.test(text) && /place 2/.test(text) && /Banks report higher deposits/.test(text), text.slice(-600));
  const link = panel.locator('a[href="/c/NICA"]').last();
  check("companies in an answer link to their page", (await link.count()) === 1);
  const source = panel.getByRole("link", { name: "Banks report higher deposits" });
  check("a source opens in a new tab without access to this one", (await source.getAttribute("target")) === "_blank" && /noopener/.test(await source.getAttribute("rel")));
  const sent = await claude("/__requests");
  const last = sent[0].messages.at(-1);
  check("Claude is told the page and his stocks, apart from his words", last.role === "system" && /Signals page/.test(last.content) && /NABIL/.test(last.content) && sent[0].messages[0].content === "What looks strongest right now, and why?", JSON.stringify(sent[0].messages).slice(0, 400));
  const parts = JSON.stringify([sent[0].system, sent[0].tools]);
  check("instructions and tools are identical on every request, so they are cached", sent.length === 2 && sent.every((r) => JSON.stringify([r.system, r.tools]) === parts));
  check("the news search is limited to listed sources", sent[0].tools.some((t) => t.type === "web_search_20260318" && t.max_uses <= 3 && t.allowed_domains.length > 3));
  await shot("3-answer");
}
{
  await claude("/__clear");
  const text = await askAndWait("And the second one?");
  const [sent] = await claude("/__requests");
  check("a follow-up carries the conversation", /You asked: And the second one\?/.test(text) && sent.messages.map((m) => m.role).join() === "user,assistant,user,system");
}
{
  const text = await askAndWait("Please use every tool");
  check("every look-up works", /Read 5 results, 0 failed/.test(text), text.slice(-300));
  const results = (await claude("/__requests")).at(-1).messages.flatMap((m) => (Array.isArray(m.content) ? m.content : [])).filter((b) => b.type === "tool_result").map((b) => (typeof b.content === "string" ? b.content : b.content.map((c) => c.text).join("")));
  const [market, company, history, record, screen] = results.map((r) => JSON.parse(r));
  check("market look-up is complete", market.indices.some((i) => i.name === "NEPSE Index" && i.level === 2623.56) && market.calls.buy > 0 && market.largest_rises.length === 5, JSON.stringify(market).slice(0, 400));
  check("company look-up is complete", company.symbol === "NABIL" && company.price.close > 0 && company.call.for.length > 0 && company.ai_ranking.place === 1 && company.ranges_80pct.length === 3 && company.last_day_brokers.trades === 120, JSON.stringify(company).slice(0, 600));
  check("history look-up covers the months", history.rows.length >= 18 && history.rows[0].length === 4);
  check("track record look-up has the test and the live results", record.ai_ranking_test.fifths["5"].rose > 0 && record.calls_test.length > 3 && record.ranges_live.length === 3);
  check("a sector can be named loosely", screen.companies.length > 3 && screen.companies.every((c) => c.sector === "Hydro Power" && c.symbol !== "API"), JSON.stringify(screen).slice(0, 300));
  const sizes = results.map((r) => r.length);
  check("look-ups stay small enough to be cheap", Math.max(...sizes) < 12000, sizes.join());
}

// ---------------------------------------------------------------- leaving and coming back
await page.reload({ waitUntil: "load" });
await page.getByRole("button", { name: "Open the assistant" }).click();
await panel.getByText("Read 5 results").waitFor();
check("the chat and the pass survive a reload, and the brief is no longer marked new", (await panel.innerText()).includes("And the second one?"));
await page.keyboard.press("Escape");
check("Escape closes it and returns to the button", (await panel.count()) === 0 && (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Open the assistant");
await page.getByRole("button", { name: "Open the assistant" }).click();
await panel.getByRole("button", { name: "More" }).click();
const reminder = await context.request.get(`${BASE}${await panel.getByRole("link", { name: /daily reminder/ }).getAttribute("href")}`);
check("the reminder is a calendar file", reminder.ok() && /text\/calendar/.test(reminder.headers()["content-type"]) && /RRULE:FREQ=WEEKLY/.test(await reminder.text()));
await panel.getByRole("button", { name: "Clear this chat" }).click();
check("the chat can be cleared", !(await panel.innerText()).includes("And the second one?") && (await page.evaluate(() => localStorage.getItem("nepse-assistant-chat-v1"))) === null);

// ---------------------------------------------------------------- when things go wrong (second server)
await page.goto(`${SECOND}/?brief=1`, { waitUntil: "load" });
await panel.getByText("Daily brief").waitFor();
check("the reminder's link opens the brief", true);
{
  const text = await askAndWait("Look up a wrong symbol");
  check("a misspelt symbol and a wrong filter come back as corrections", /refused:.*No (company|listed)/.test(text.replace(/\n/g, " ")) && (text.match(/refused/g) ?? []).length === 2, text.slice(-400));
}
{
  const text = await askAndWait("Show me something hostile");
  check("code in an answer is shown as words, never run", (await page.evaluate(() => window.hacked)) === undefined && /<script>/.test(text) && (await panel.locator("img, script, a[href^='javascript'], a[href^='//']").count()) === 0 && (await panel.locator('a[href="/signals"]').count()) === 1);
}
{
  await claude("/__clear");
  const text = await askAndWait("Go on forever");
  const steps = (await claude("/__requests")).length;
  check("a question that never ends is stopped", steps === 8 && /couldn't finish/.test(text), `${steps} requests; ${text.slice(-200)}`);
}
check("a declined question says so", /can't answer that one/.test(await askAndWait("Please refuse")));
check("a cut answer says so", /cut short/.test(await askAndWait("Get cut off")));
{
  const text = await askAndWait("Now drop the line");
  check("a dropped answer keeps what came and offers another try", /Half of an/.test(text) && /Try again/.test(text), text.slice(-300));
}
{
  await ask("Answer slowly");
  await panel.getByText(/word word word/).waitFor();
  const during = (await claude("/__open")).open;
  await panel.getByRole("button", { name: "Stop" }).click();
  await settled();
  await sleep(500);
  check("Stop also stops Claude, so it costs nothing more", during === 1 && (await claude("/__open")).open === 0);
}
{
  const text = await askAndWait("There is no credit left");
  check("spent credit is explained", /credit has run out/.test(text), text.slice(-200));
  const limited = await askAndWait("One question too far");
  check("the ninth question in a minute is held back, and the question is kept", /a lot of questions/.test(limited) && /One question too far/.test(limited), limited.slice(-200));
}

// ---------------------------------------------------------------- strangers
{
  const stranger = await browser.newContext();
  const post = (path, headers, data) => stranger.request.post(BASE + path, { headers, data });
  const turns = { turns: [{ role: "user", text: "hello" }] };
  check("without the code there is no answer and no brief", (await post("/api/assistant", { origin: BASE }, turns)).status() === 401 && (await post("/api/assistant/brief", { origin: BASE }, {})).status() === 401);
  const forged = { origin: BASE, cookie: `nepse-assistant=${Date.now() + 9e9}.AAAA` };
  check("a made-up pass is refused", (await post("/api/assistant", forged, turns)).status() === 401);
  check("other sites cannot use it, even in his browser", (await context.request.post(`${BASE}/api/assistant`, { headers: { origin: "https://evil.example" }, data: turns })).status() === 403 && (await context.request.post(`${BASE}/api/assistant`, { data: turns })).status() === 403);
  check("a malformed request is refused", (await fromPage("/api/assistant", "nonsense")) === 400 && (await fromPage("/api/assistant", "null")) === 400 && (await fromPage("/api/assistant", '{"turns":[{"role":"assistant","text":"x"}]}')) === 400);
  const tries = [];
  for (let i = 0; i < 7; i++) tries.push((await post("/api/assistant/access", { origin: BASE }, { code: `guess number ${i}` })).status());
  check("guessing the code is stopped after a few tries", tries.filter((s) => s === 401).length <= 5 && tries.at(-1) === 429, tries.join());
  await stranger.close();
}

// ---------------------------------------------------------------- a phone, and signing out
{
  const phone = await browser.newContext({ ...devices["iPhone 13"], storageState: await context.storageState() });
  const p = await phone.newPage();
  p.setDefaultTimeout(8000);
  await p.goto(`${BASE}/?brief=1`, { waitUntil: "load" });
  await p.getByText("Daily brief").waitFor();
  const dialog = p.getByRole("dialog", { name: "Assistant" });
  const size = await dialog.boundingBox(), screen = p.viewportSize();
  const overflow = await dialog.evaluate((el) => [...el.querySelectorAll("*")].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1).length);
  check("on a phone it fills the screen and nothing sticks out", size.width === screen.width && size.height >= screen.height - 1 && overflow === 0, JSON.stringify({ size, screen, overflow }));
  check("on a phone the keyboard does not jump up", (await p.evaluate(() => document.activeElement?.tagName)) !== "TEXTAREA");
  await shot("4-phone-brief", p);
  await dialog.getByLabel("Your question").fill("What looks strongest?");
  await dialog.getByRole("button", { name: "Send" }).click();
  await dialog.getByText("Sources").waitFor();
  await shot("5-phone-answer", p);
  await dialog.locator('a[href="/c/NICA"]').last().click();
  await p.waitForURL(/\/c\/NICA/);
  check("on a phone, opening a company closes the chat", (await dialog.count()) === 0);
  await phone.close();
}
const signedIn = await fromPage("/api/assistant/brief", "{}");
await panel.getByRole("button", { name: "More" }).click();
await panel.getByRole("button", { name: /Sign out/ }).click();
await panel.getByLabel("Your code").waitFor();
check("signing out locks this device", signedIn === 200 && (await fromPage("/api/assistant/brief", "{}")) === 401);

// ---------------------------------------------------------------- dark
{
  const dark = await browser.newContext({ viewport: { width: 1280, height: 860 }, colorScheme: "dark" });
  const p = await dark.newPage();
  await p.goto(`${BASE}/?brief=1`, { waitUntil: "load" });
  await p.getByLabel("Your code").waitFor();
  await shot("6-dark", p);
  await dark.close();
}
check("no console errors or warnings", problems.length === 0, problems.slice(0, 4).join(" | "));
await browser.close();
console.log(`\n${passed} passed, ${failures} failed`);
process.exit(failures);
