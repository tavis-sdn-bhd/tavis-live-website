// Markdown for agents: which requests get it and where each page's Markdown lives. The Worker (src/worker.ts) uses
// this; scripts/agents/markdown.ts writes the files. No path aliases, so `node --test` can import it as is.

/** How an Accept header ranks a media type: the quality of its most specific matching range, and whether that range
    names the type itself rather than a wildcard. No matching range is quality 0. */
function rank(accept: string, type: string): { q: number; named: boolean } {
  const [major] = type.split("/");
  let best = { specificity: -1, q: 0 };
  for (const part of accept.split(",")) {
    const [range = "", ...params] = part.split(";").map((piece) => piece.trim().toLowerCase());
    const specificity = range === type ? 2 : range === `${major}/*` ? 1 : range === "*/*" ? 0 : -1;
    if (specificity <= best.specificity) continue;
    const qParam = params.find((param) => param.startsWith("q="));
    const q = qParam === undefined ? 1 : Number(qParam.slice(2));
    best = { specificity, q: Number.isFinite(q) ? q : 0 };
  }
  return { q: best.q, named: best.specificity === 2 };
}

export type Representation = "markdown" | "html";

/** Which of a page's two forms a request accepts best, or null when it accepts neither (406). HTML is the default:
    for no Accept header, a wildcard or a browser. Markdown when the request names text/markdown and ranks it at least
    as high as HTML (Claude Code and Copilot send text/markdown and text/html at equal weight), or when it accepts only
    Markdown. */
export function negotiate(accept: string | null): Representation | null {
  if (!accept?.trim()) return "html";
  const markdown = rank(accept, "text/markdown");
  const html = rank(accept, "text/html");
  if (markdown.named && markdown.q > 0 && markdown.q >= html.q) return "markdown";
  if (html.q > 0) return "html";
  return markdown.q > 0 ? "markdown" : null;
}

/** Where a page's Markdown is in the static assets. Pages are built as /about.html (astro.config.mjs `build.format`),
    so its Markdown is /about.md, and the home page's is /index.md. */
export function markdownPath(pathname: string): string {
  const page = pathname.replace(/\/+$/, "");
  return page === "" ? "/index.md" : `${page}.md`;
}

export const markdownType = "text/markdown; charset=utf-8";

/** The 406 body, which lists what the page can be (RFC 9110 §15.5.7). */
export function notAcceptableText(accept: string): string {
  return `This page is available as:\n- text/html\n- text/markdown\n\nYou asked for: ${accept}\n`;
}

/** The 404 page for an agent: what went wrong and where to find what exists. */
export function notFoundMarkdown(pathname: string, siteUrl: string): string {
  return [
    "# Page not found",
    "",
    `There is no page at \`${pathname}\` on Tavis's website. It may have moved, or the address may be mistyped.`,
    "",
    `- Every page, with its Markdown version: ${siteUrl}/llms.txt`,
    `- Sitemap: ${siteUrl}/sitemap-pages.xml`,
    `- Home: ${siteUrl}/`,
    "",
  ].join("\n");
}
