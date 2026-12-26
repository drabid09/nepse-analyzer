import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFeed } from "./news.ts";

const item = (title: string, link: string, date: string, text = "") => `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><description>${text}</description></item>`;

test("a feed becomes plain text items, newest first", () => {
  const xml = `<rss><channel>${item("Old", "https://a.example/1", "Thu, 17 Dec 2026 10:00:00 +0000")}${item("<![CDATA[Banks &#8217; profit &amp; loss]]>", "<![CDATA[https://a.example/2]]>", "Fri, 25 Dec 2026 12:25:05 +0000", "<![CDATA[<p>First <b>words</b>.</p> <p>The post <a>x</a> appeared first on Y.</p>]]>")}</channel></rss>`;
  assert.deepEqual(parseFeed(xml, "Paper"), [
    { title: "Banks ’ profit & loss", url: "https://a.example/2", paper: "Paper", date: "2026-12-25", excerpt: "First words ." },
    { title: "Old", url: "https://a.example/1", paper: "Paper", date: "2026-12-17", excerpt: "" },
  ]);
});

test("damaged or unsafe items are left out, and marks in a headline cannot pose as sources", () => {
  const good = "Fri, 25 Dec 2026 12:25:05 +0000";
  const xml = [item("a", "javascript:alert(1)", good), item("b", "http://a.example/", good), item("c", "https://a.example/", "no date"), item("", "https://a.example/", good), "<item><title>cut off"].join("");
  assert.deepEqual(parseFeed(xml, "P"), []);
  assert.deepEqual(parseFeed("<html>not a feed</html>", "P"), []);
  assert.equal(parseFeed(item("See [n1] &lt;script&gt;", "https://a.example/", good), "P")[0].title, "See n1 script".replace("script", "").trim());
});

test("long texts are cut at a word", () => {
  const [n] = parseFeed(item("t", "https://a.example/", "Fri, 25 Dec 2026 12:25:05 +0000", "word ".repeat(100)), "P");
  assert.ok(n.excerpt.length <= 241 && n.excerpt.endsWith("word…"));
});
