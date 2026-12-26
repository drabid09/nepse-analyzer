// Click-through tests for the assistant, against a production build, the mock database and the
// stand-in for the free AI and the news feeds. They check the site's side only (access, brief, look-ups, streaming, failures,
// safety of what is shown), not how good the AI's own answers are.
//
//   node e2e/mock-postgrest.mjs & node e2e/mock-ai.mjs &
//   export SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_ANON_KEY=sb_publishable_test
//   export AI_BASE_URL=http://127.0.0.1:54322/v1 NEWS_BASE_URL=http://127.0.0.1:54322 AI_MODELS=model-a,model-b AI_API_KEY=test ASSISTANT_CODE="test code for the mock"
//   npm run build && (npx next start -p 3100 & npx next start -p 3102 &)
//   node e2e/assistant.mjs
//
// Two servers, because each allows eight questions a minute and the tests ask more.

import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const SECOND = process.env.SECOND_URL ?? "http://127.0.0.1:3102";
const AI = process.env.MOCK_AI_URL ?? "http://127.0.0.1:54322";
const CODE = process.env.ASSISTANT_CODE ?? "test code for the mock";
const SHOTS = process.env.SHOTS; // a folder for screenshots, if wanted
let failures = 0, passed = 0;
const check = (name, ok, detail = "") => { ok ? passed++ : failures++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? `  (${detail})` : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ai = (path) => fetch(AI + path).then((r) => r.json());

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
const settled = (timeout) => panel.getByRole("button", { name: "Send" }).waitFor(timeout ? { timeout } : {});
/** A request made by the page itself, so with its pass: test tools do not send secure cookies over plain http. */
const fromPage = (path, body) => page.evaluate(async ([path, body]) => (await fetch(path, { method: "POST", body })).status, [path, body]);
/** The data the site put in front of a question. */
const given = (request) => JSON.parse(/^DATA [^\n]*:\n([\s\S]*)\n\nQUESTION[^\n]*:/.exec(request.messages.at(-1).content)[1]);
const ask = async (q) => { await box.fill(q); await box.press("Enter"); };
const askAndWait = async (q, timeout) => { await ask(q); await sleep(150); await settled(timeout); return panel.innerText(); };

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
await ai("/__clear");
await panel.getByRole("button", { name: /What looks strongest/ }).click();
await panel.getByText("Sources").waitFor();
{
  const text = await panel.innerText();
  check("an answer uses the looked-up numbers and shows its sources", /NABIL ranks first/.test(text) && /place 2/.test(text) && /Banks reported higher deposits \(25 Dec\) \(source\)/.test(text) && /Banks report higher deposits/.test(text) && !/\[n\d/.test(text) && !/Check before/.test(text), text.slice(-600));
  check("companies in an answer link to their page", (await panel.locator('a[href="/c/NICA"]').last().count()) === 1);
  const source = panel.getByRole("link", { name: "source" });
  check("a source opens in a new tab without access to this one", (await source.getAttribute("href")) === "https://english.onlinekhabar.com/deposits" && (await source.getAttribute("target")) === "_blank" && /noopener/.test(await source.getAttribute("rel")));
  const sent = await ai("/__requests");
  check("one question costs one request to the free AI, asked to think briefly", sent.length === 1 && sent[0].model === "model-a" && sent[0].reasoning_effort === "low", `${sent.length} requests`);
  const all = JSON.stringify(sent[0]);
  check("no names are sent to it, and his stars only when he asks about them", !/Sanjeev|Drabid/i.test(all) && !/his_starred/.test(all.split("QUESTION")[0].split("DATA (")[1]));
  const data = given(sent[0]);
  check("it gets the market, the ranking and fresh market news only", data.market.indices.some((i) => i[0] === "NEPSE Index" && i[1] === 2623.56) && data.market.calls.buy > 0 && data.worst_in_ai_ranking.length === 8 && data.why_best_and_worst.NABIL.helped_its_place.length > 0 && data.why_best_and_worst.NABIL.for_the_call.length > 0 && data.news.length === 2 && !/long ago|cricket/.test(data.news.join()), JSON.stringify(data.news));
  await shot("3-answer");
}
{
  await ai("/__clear");
  const text = await askAndWait("And why the second one?");
  const [sent] = await ai("/__requests");
  check("a follow-up carries the conversation and looks up the same companies", /You asked: And why the second one\?/.test(text) && sent.messages.map((m) => m.role).join() === "system,user,assistant,user" && given(sent).companies_he_asks_about.map((c) => c.symbol).join() === "NABIL,NICA,GBIME", JSON.stringify(given(sent).companies_he_asks_about?.map((c) => c.symbol)));
}
{
  await ai("/__clear");
  await askAndWait("How did nabil do over the past years, and can I trust the calls?");
  const [sent] = await ai("/__requests"), data = given(sent), [c] = data.companies_he_asks_about;
  check("company look-up is complete", c.symbol === "NABIL" && c.price.close > 0 && c.call.for.length > 0 && c.ai_ranking.place === 1 && c.ranges_80pct.length === 3 && c.last_day_brokers.top_buyers[0] === 58, JSON.stringify(c).slice(0, 700));
  check("history and track record are added when asked for", Object.keys(c.quarter_end_closes_corrected_for_bonus).length >= 6 && data.track_record.calls_test.length > 3 && data.track_record.price_ranges_live.length === 3);
  check("news about the company comes first, unrelated news is left out", /announces a dividend/.test(data.news[0]) && !/unrelated/.test(data.news.join()), JSON.stringify(data.news));
  check("a request stays small enough for the free service", JSON.stringify(sent).length < 40_000, `${JSON.stringify(sent).length} characters`);
}
// Here because each test server takes 8 questions a minute, like the real one.
{
  await ai("/__clear");
  const text = await askAndWait("The first one goes silent", 20_000), sent = await ai("/__requests");
  await page.waitForTimeout(300);
  check("when a model says nothing, the next one is asked and the silent one is stopped", /You asked: The first one goes silent/.test(text) && sent.map((r) => r.model).join() === "model-a,model-b" && (await ai("/__open")).open === 0, text.slice(-300));
}
{
  await ai("/__clear");
  const text = await askAndWait("Try an unknown setting"), sent = await ai("/__requests");
  check("the next question goes straight to the model that answered; one that does not know the thinking setting is asked again without it", /You asked: Try an unknown setting/.test(text) && sent.map((r) => `${r.model} ${r.reasoning_effort}`).join() === "model-b low,model-b undefined", JSON.stringify(sent.map((r) => [r.model, r.reasoning_effort])));
}
{
  await ai("/__clear");
  await askAndWait("How are my stocks, and hydro?");
  const data = given((await ai("/__requests"))[0]);
  check("his stars and a sector are looked up when asked for", data.his_starred_companies[0][0] === "NABIL" && data["sector Hydro Power"].length > 3 && data["sector Hydro Power"].every((r) => r[1] === "Hydro Power"));
}

// ---------------------------------------------------------------- leaving and coming back
await page.reload({ waitUntil: "load" });
await page.getByRole("button", { name: "Open the assistant" }).click();
await panel.getByText("You asked: How are my stocks, and hydro?").waitFor();
check("the chat and the pass survive a reload, and the brief is no longer marked new", (await panel.innerText()).includes("And why the second one?"));
await page.keyboard.press("Escape");
check("Escape closes it and returns to the button", (await panel.count()) === 0 && (await page.evaluate(() => document.activeElement?.getAttribute("aria-label"))) === "Open the assistant");
await page.getByRole("button", { name: "Open the assistant" }).click();
await panel.getByRole("button", { name: "More" }).click();
const reminder = await context.request.get(`${BASE}${await panel.getByRole("link", { name: /daily reminder/ }).getAttribute("href")}`);
check("the reminder is a calendar file", reminder.ok() && /text\/calendar/.test(reminder.headers()["content-type"]) && /RRULE:FREQ=WEEKLY/.test(await reminder.text()));
await panel.getByRole("button", { name: "Clear this chat" }).click();
check("the chat can be cleared", !(await panel.innerText()).includes("And why the second one?") && (await page.evaluate(() => localStorage.getItem("nepse-assistant-chat-v1"))) === null);

// ---------------------------------------------------------------- when things go wrong (second server)
await page.goto(`${SECOND}/?brief=1`, { waitUntil: "load" });
await panel.getByText("Daily brief").waitFor();
check("the reminder's link opens the brief", true);
{
  await ai("/__clear");
  const text = await askAndWait("The first model is busy");
  const sent = await ai("/__requests");
  check("when one model's allowance is used up, the next one answers", /You asked: The first model is busy/.test(text) && sent.map((r) => r.model).join() === "model-a,model-b");
}
{
  const text = await askAndWait("Everything is used up");
  check("with no AI left he still gets the figures and the news", /reached its limit/.test(text) && /place 1 of/.test(text) && /NEPSE falls 65 points/.test(text) && (await panel.locator('a[href="/c/NABIL"]').count()) > 0, text.slice(-500));
}
{
  const text = await askAndWait("Invent something");
  check("figures that are not in the data are pointed out", /Check before relying on: Rs 98,765\.43, 77\.7%/.test(text), text.slice(-300));
}
{
  const text = await askAndWait("Show me something hostile");
  check("code in an answer is shown as words, never run", (await page.evaluate(() => window.hacked)) === undefined && /<script>/.test(text) && (await panel.locator("img, script, a[href^='javascript'], a[href^='//']").count()) === 0 && (await panel.locator('a[href="/signals"]').count()) === 1);
}
check("a declined question says so", /would not answer that one/.test(await askAndWait("Please refuse")));
check("a cut answer says so", /cut short/.test(await askAndWait("Get cut off")));
{
  const text = await askAndWait("Now drop the line");
  check("a dropped answer keeps what came and offers another try", /Half of an/.test(text) && /Try again/.test(text), text.slice(-300));
}
{
  await ask("Answer slowly");
  await panel.getByText(/word word word/).waitFor();
  const during = (await ai("/__open")).open;
  await panel.getByRole("button", { name: "Stop" }).click();
  await settled();
  await sleep(500);
  check("Stop also stops the AI", during === 1 && (await ai("/__open")).open === 0);
}
{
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
