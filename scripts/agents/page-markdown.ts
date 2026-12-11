// A built page as Markdown, for agents: its title, description and address as front matter, then its <main>.
import { HTMLElement, parse, TextNode } from "node-html-parser";
import { NodeHtmlMarkdown } from "node-html-markdown";

const converter = new NodeHtmlMarkdown({ bulletMarker: "-" });

/** What a page shows only to sighted readers or a script, or what is only there to be clicked. */
const dropped = ['[aria-hidden="true"]', "svg", "script", "style", "template", "noscript", "button", 'img[alt=""]', "img:not([alt])"];

/** Two elements with nothing between them read as one word once their tags are gone ("From" "RM70" → "FromRM70"),
    though the page sets them apart. A space between keeps them apart; Markdown collapses any extra. */
function spaceSiblings(element: HTMLElement) {
  if (element.tagName === "PRE") return;
  const children = element.childNodes;
  for (let i = children.length - 1; i > 0; i--) {
    if (children[i - 1] instanceof HTMLElement && children[i] instanceof HTMLElement) children.splice(i, 0, new TextNode(" ", element));
  }
  for (const child of children) if (child instanceof HTMLElement) spaceSiblings(child);
}

/** The page's Markdown, or null for a page search engines are told to skip or that names no address (the 404, /get). */
export function pageMarkdown(html: string): string | null {
  const page = parse(html);
  const robots = page.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "";
  const url = page.querySelector('link[rel="canonical"]')?.getAttribute("href");
  const main = page.querySelector("main");
  if (/noindex/i.test(robots) || !url || !main) return null;

  for (const selector of dropped) for (const element of main.querySelectorAll(selector)) element.remove();
  // A link whose only content was a logo is named by its aria-label.
  for (const link of main.querySelectorAll("a[aria-label]")) {
    const label = link.getAttribute("aria-label");
    if (label && !link.text.trim()) link.set_content(new TextNode(label, link));
  }
  // Links and images as full addresses, so an agent can follow them from the Markdown alone.
  for (const element of main.querySelectorAll("a[href], img[src]")) {
    const attribute = element.tagName === "A" ? "href" : "src";
    const value = element.getAttribute(attribute);
    if (value) element.setAttribute(attribute, new URL(value, url).href);
  }
  spaceSiblings(main);

  const body = converter
    .translate(main.innerHTML)
    // Word joiners and soft hyphens only steer line breaks.
    .replace(/[⁠­]/g, "")
    .trim();
  const meta = {
    title: page.querySelector("title")?.text ?? "",
    description: page.querySelector('meta[name="description"]')?.getAttribute("content") ?? "",
    url,
  };
  const frontMatter = Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value.replace(/[⁠­]/g, ""))}`);
  return `---\n${frontMatter.join("\n")}\n---\n\n${body}\n`;
}
