import assert from "node:assert/strict";
import { test } from "node:test";
import { markdownPath, negotiate, notAcceptableText, notFoundMarkdown } from "./markdown.ts";

test("an agent that asks for Markdown gets it", () => {
  assert.equal(negotiate("text/markdown"), "markdown");
  assert.equal(negotiate("TEXT/MARKDOWN; charset=utf-8"), "markdown");
  assert.equal(negotiate("text/markdown, text/html;q=0.9"), "markdown");
  assert.equal(negotiate("text/html;q=0.5, text/markdown"), "markdown");
  // Tied at q=1, as Claude Code, Copilot CLI and Microsoft Copilot send it.
  assert.equal(negotiate("text/markdown, text/html, */*"), "markdown");
  // Only Markdown is acceptable.
  assert.equal(negotiate("text/html;q=0, */*"), "markdown");
});

test("a browser, no Accept header or a wildcard gets HTML", () => {
  assert.equal(negotiate("text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"), "html");
  assert.equal(negotiate(null), "html");
  assert.equal(negotiate(""), "html");
  assert.equal(negotiate("*/*"), "html");
  assert.equal(negotiate("text/*"), "html");
  assert.equal(negotiate("text/html, text/markdown;q=0.5"), "html");
  assert.equal(negotiate("text/markdownish, text/html"), "html");
});

test("a request that accepts neither form gets nothing, for a 406", () => {
  assert.equal(negotiate("application/pdf"), null);
  assert.equal(negotiate("text/markdown;q=0"), null);
  assert.equal(negotiate("application/json, text/html;q=0"), null);
  assert.match(notAcceptableText("application/pdf"), /text\/html\n- text\/markdown\n\nYou asked for: application\/pdf/);
});

test("each page's Markdown sits beside its built HTML", () => {
  assert.equal(markdownPath("/"), "/index.md");
  assert.equal(markdownPath(""), "/index.md");
  assert.equal(markdownPath("/about"), "/about.md");
  assert.equal(markdownPath("/ms/"), "/ms.md");
  assert.equal(markdownPath("/tutors/ms-aida"), "/tutors/ms-aida.md");
});

test("the Markdown 404 says what went wrong and links to the site's index", () => {
  const body = notFoundMarkdown("/no-such-page", "https://www.tavis.live");
  assert.match(body, /^# Page not found/);
  assert.match(body, /`\/no-such-page`/);
  assert.match(body, /https:\/\/www\.tavis\.live\/llms\.txt/);
  assert.match(body, /https:\/\/www\.tavis\.live\/sitemap-pages\.xml/);
});
