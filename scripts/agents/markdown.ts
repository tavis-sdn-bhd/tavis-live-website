// Writes each built page's Markdown beside it, after `astro build`:
//   node scripts/agents/markdown.ts
// /about.html gets /about.md, which agents find through /llms.txt, and the Worker serves /index.md to an agent that
// asks the home page for Markdown (src/worker.ts). Exits 1 when the home page has none.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { pageMarkdown } from "./page-markdown.ts";

const assets = path.resolve(import.meta.dirname, "../../.cloudflare/output/v1/workers/default/assets");
const pages = (await readdir(assets, { recursive: true })).filter((file) => file.endsWith(".html"));

let written = 0;
for (const page of pages) {
  const markdown = pageMarkdown(await readFile(path.join(assets, page), "utf8"));
  if (markdown === null) continue;
  await writeFile(path.join(assets, page.replace(/\.html$/, ".md")), markdown);
  written++;
}

const home = await readFile(path.join(assets, "index.md"), "utf8").catch(() => "");
if (!home) {
  console.error(`No index.md in ${assets}. The home page had no Markdown, so agents would get none.`);
  process.exit(1);
}
console.log(`Markdown written for ${written} of ${pages.length} pages.`);
