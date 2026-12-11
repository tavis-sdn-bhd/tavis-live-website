import assert from "node:assert/strict";
import { test } from "node:test";
import { pageMarkdown } from "./page-markdown.ts";

const page = (head: string, main: string) =>
  `<!doctype html><html><head><title>Rewards — Tavis</title><meta name="description" content="Earn points.">${head}</head>` +
  `<body><header><a href="/">Home</a></header><main id="main">${main}</main><footer>Footer</footer></body></html>`;
const canonical = '<link rel="canonical" href="https://www.tavis.live/rewards">';

test("front matter names the page, then its main content follows", () => {
  const markdown = pageMarkdown(page(canonical, "<h1>Real rewards</h1><p>Earn points as you learn.</p>"));
  assert.equal(
    markdown,
    '---\ntitle: "Rewards — Tavis"\ndescription: "Earn points."\nurl: "https://www.tavis.live/rewards"\n---\n\n# Real rewards\n\nEarn points as you learn.\n',
  );
});

test("header, footer, hidden and decorative parts are left out", () => {
  const markdown = pageMarkdown(
    page(canonical, '<h1>Real rewards</h1><div aria-hidden="true">Mascot</div><svg><text>Logo</text></svg><button>Menu</button><img src="/a.png" alt="">'),
  );
  assert.ok(markdown);
  for (const gone of ["Home", "Footer", "Mascot", "Logo", "Menu", "a.png"]) assert.ok(!markdown.includes(gone), gone);
});

test("links and images become full addresses, and a logo link is named by its label", () => {
  const markdown = pageMarkdown(
    page(canonical, '<a href="/rewards#vouchers">Vouchers</a><img src="/kfc.png" alt="KFC voucher"><a href="https://news.example/tavis" aria-label="News article"><img src="/logo.svg" alt=""></a>'),
  );
  assert.ok(markdown);
  assert.match(markdown, /\[Vouchers\]\(https:\/\/www\.tavis\.live\/rewards#vouchers\)/);
  assert.match(markdown, /!\[KFC voucher\]\(https:\/\/www\.tavis\.live\/kfc\.png\)/);
  assert.match(markdown, /\[News article\]\(https:\/\/news\.example\/tavis\)/);
});

test("elements the page sets apart stay apart, and line-break hints are dropped", () => {
  const markdown = pageMarkdown(page(canonical, "<p><span>From</span><span>RM70</span><span>a month</span></p><p>Form 1⁠–⁠5</p>"));
  assert.ok(markdown);
  assert.match(markdown, /From RM70 a month/);
  assert.match(markdown, /Form 1–5/);
});

test("a page kept out of search, or with no address, gets no Markdown", () => {
  assert.equal(pageMarkdown(page(`${canonical}<meta name="robots" content="noindex, follow">`, "<h1>Get the app</h1>")), null);
  assert.equal(pageMarkdown(page("", "<h1>Page not found</h1>")), null);
});
