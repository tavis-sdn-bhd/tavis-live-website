// Saves each built page two trips to the server, after `astro build`:
//   node scripts/site/inline.ts
// - Its CSS goes into the page. The browser can't draw anything until it has the CSS, and as a file it only starts to
//   fetch it once the page has arrived.
// - Its script is linked directly. The bundler splits the page script in two, a file whose only line imports the other,
//   so the browser found the second only after fetching the first.
// Pages the Worker renders keep the files, which stay where they are.
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const assets = path.resolve(import.meta.dirname, "../../.cloudflare/output/v1/workers/default/assets");
const files = new Map<string, Promise<string>>();
const asset = (url: string) => {
  let file = files.get(url);
  if (!file) files.set(url, (file = readFile(path.join(assets, url), "utf8")));
  return file;
};

let styles = 0;
let scripts = 0;
const pages = (await readdir(assets, { recursive: true })).filter((file) => file.endsWith(".html"));
for (const page of pages) {
  const file = path.join(assets, page);
  let html = await readFile(file, "utf8");
  for (const [link, href] of html.matchAll(/<link rel="stylesheet" href="(\/_astro\/[^"]+\.css)">/g)) {
    const css = await asset(href);
    // A relative url() would point somewhere else from inside the page.
    if (/url\(["']?(?!["']?(\/|data:|#))/.test(css) || css.includes("</style")) throw new Error(`${href} can't go into ${page}: it has a relative URL or closes its own tag`);
    html = html.replace(link, () => `<style>${css}</style>`);
    styles++;
  }
  for (const [script, src] of html.matchAll(/<script type="module" src="(\/_astro\/[^"]+\.js)">/g)) {
    const target = /^import\s*["']\.\/([^"']+)["'];?\s*$/.exec(await asset(src))?.[1];
    if (!target) continue;
    html = html.replace(script, () => `<script type="module" src="/_astro/${target}">`);
    scripts++;
  }
  await writeFile(file, html);
}

// Either is 0 only if the build's markup changed shape, which would quietly undo this.
if (styles === 0 || scripts === 0) {
  console.error(`Nothing inlined: ${styles} stylesheets and ${scripts} scripts found in ${pages.length} pages.`);
  process.exit(1);
}
console.log(`${pages.length} pages: ${styles} stylesheets inlined, ${scripts} scripts linked directly.`);
