# Tavis website

The marketing website for [Tavis](https://tavis.live): free practice and online tuition for Form 1–5 students in Malaysia.

Built by [Cynco](https://cynco.io). The repository moves to Tavis at handover.

## Stack

- [Astro](https://astro.build) renders the pages on a Cloudflare Worker.
- [EmDash](https://emdashcms.com) 1.5 is the CMS. Its admin is at `/_emdash/admin`, with content in D1 and media in R2.
- React draws the pages at build time. In the browser a page runs one small script, and React loads only for the parts that need it (Speed, below).
- Tailwind CSS 4 provides the design tokens, in `src/styles/globals.css`.

## Status

Design BA is ported from the proposal site and served at `/`. The old `/ba` addresses redirect there, and so do tavis.live's old addresses (`public/_redirects`).

BA's pages, the blog, `/get` and the 404 page are pre-rendered (`export const prerender = true`): built once at deploy and served as static files, so they never wake the Worker and cost no CPU. They only change with a deploy. The home page is the one exception: it reaches the Worker first so an agent can ask for its Markdown (Agents, below). The Worker answers it from the static files without starting EmDash, so it costs a request on the plan's daily allowance but almost no CPU. The Worker handles only what has to be live: EmDash's admin and API, the media library's files, and the contact form's submissions. On Workers' free plan a Worker request may use 10 ms of CPU and EmDash's start-up alone takes more, so those routes can fail there with Cloudflare's error 1102; the paid plan lifts the limit. The blog was rendered by the Worker until its posts began failing that way.

`/get` is the footer QR code's target. Phones are redirected to their app store, and other devices see the store badges.

Any unknown path returns a 404 page in BA's style, with a link to every page.

Tavis's staff edit the blog, the class timetable and its public holidays in EmDash (Editing, below). The rest of the page copy lives in `src/lib/content.ts` and `src/lib/pages.ts`.

## Languages

The site is in English at `/` and Malay at `/ms`. The header links each page to its twin, and each page names both in `hreflang` tags. The blog and `/get` are English-only, so both languages link to them unchanged (`src/lib/locale.ts`).

English is the source. `scripts/i18n/generate.ts` writes the Malay site as a twin of `src` under `src/ms`, plus its pages under `src/pages/ms`. It swaps every string the dictionary `i18n/ms.json` has word for word. Both folders are generated and gitignored, and `pnpm dev` and `pnpm build` regenerate them first.

- **Change English copy** in `src` as usual, then add the new Malay line to `i18n/ms.json`.
- **Check coverage** with `pnpm i18n:check`. It lists every English string with no Malay and every dictionary entry nothing uses, and exits 1 on either.
- **`translations`** maps English to Malay for every file. A template literal's key is its source between the backticks, `${…}` included. The Malay must use the same `${…}` expressions, in any order.
- **`keep`** lists English that stays English in Malay: names, brands, subjects, and the students' quotes.
- **`files`** holds a per-file entry, for a string that needs a different Malay in one place.
- **Untranslated on purpose:** the coded app screens (`phone-app`, `stageshow`, `app-demos`, the practice question), which show the real app's own UI.

Both languages share one header. Its Get Tavis label drops its last word on narrow bars, later for a long label like the Malay one (`header.tsx`). Five FAQ answers use Tavis's own Malay wording from the brief.

## Develop

```bash
pnpm install
pnpm dev
```

`pnpm dev` and `pnpm build` first run two generators. Neither runs on the Worker, and both skip files that are already up to date:

- `scripts/image-variants.mjs` writes WebP width variants of `public/assets` to `public/variants`, plus the manifest that `src/components/image.tsx` reads.
- `scripts/og-cards.tsx` renders each page's Open Graph card to `public/og/ba/<page>.png` with Satori and resvg. The cards are listed in `src/og/cards.ts`, and the renderer is `scripts/og/card.tsx`.

The first visit to `/_emdash/admin` runs EmDash's setup. Locally, the dev server prints a bypass link that signs you in as an admin without a passkey.

## Layout

| Path | What |
|---|---|
| `src/pages/` | One Astro route per page. `src/pages/ms/` is generated (Languages, above) |
| `src/layouts/Ba.astro` | The `<head>`, and BA's header, footer and WhatsApp button |
| `src/views/ba/` | Each page's body, drawn by React at build time; the blog's views are Astro components in `src/views/ba/blog/` |
| `src/runtime/` | The script every page runs: the menu, the phones, Tavi's movement, the chat button |
| `src/islands/` | The parts that do load React, and when each one wakes |
| `src/lib/blog.ts` | The blog's queries, paths, dates and reading time |
| `scripts/blog/` | The blog's inventory, import and checks |
| `scripts/cms/` | Applying `seed/seed.json` to a deployed site, and the timetable's one-time import |
| `plugins/site-rebuild.ts` | The EmDash plugin that rebuilds the site when something is published |
| `docs/editing-guide.md` | The guide for Tavis's staff |
| `seed/` | EmDash's seed, the blog inventory and the posts' original images |
| `src/components/` | The React components the pages share |
| `src/lib/site.ts` | Pages, titles, and each language's path prefix |
| `src/og/cards.ts` | Each page's Open Graph card: its words and its art |
| `src/middleware.ts` | Contact form rate limits and checks, security headers |
| `public/_headers`, `public/_redirects` | The same headers for static files and pre-rendered pages, and the redirects from old addresses, applied by Cloudflare before the Worker |

## Speed

A page is finished HTML. `astro build` draws its React components once, and no `client:` directive sends them to the browser, so **an effect or an event handler in a page's component does nothing on the site** unless one of these gives it life:

- **`src/runtime/start.ts`**, about 5 KB compressed, runs on every page. It finds the drawn parts by their `data-` attributes and moves them: the header and its menu, scenes, counters, FAQ answers, store links, the phones' fit, the about page's journey, the scroll cue and the WhatsApp button. Tavi's movement is a second file (`tavi.ts`), loaded once the page is idle. It uses the same poses and loops as `mascot.tsx` (`mascot-rig.ts`).
- **`src/islands/`** wraps the components that keep React: the class card, the timetable, the tutor filter, the practice question, the avatar shop, the contact form, and a tutor's live tag and video. Import one from `@/islands/…` in a page and its markup is sent with the page; React loads when the visitor nears it or, for the form and the video, touches it. To add one, wrap it with `slot` and list it in `registry.ts`. Its props are sent as JSON.

Three more things keep pages quick. `scripts/site/inline.ts` puts each built page's CSS in the page, so nothing is waited for before the first paint. Sections off screen are not laid out until they are near (`content-visibility` in `globals.css`). Chrome fetches the next page when a link is pointed at (`speculationrules` in `Ba.astro`).

## Blog

The blog is at `/blog`, its later pages at `/blog/page/<n>`, a post at `/blog/<slug>`. Posts live in EmDash's `posts` collection, which `seed/seed.json` defines; EmDash applies it at setup. The pages send no script of their own.

The blog's pages are built with the site, from the posts published in the deployed database at that moment. **A post published, edited or unpublished in the admin shows on the site after the next build**, which the admin starts by itself once Workers Builds is set up (Editing, below). The build reaches the database over a remote binding (Deploy, below).

The 56 posts from the old tavis.live (Webflow) were brought over in three steps, each a script you can rerun:

1. `pnpm blog:inventory` reads tavis.live's sitemap, `/blog` and every post, and writes `seed/blog-inventory.json`: each post's text as served, its body as Portable Text, its SEO fields, and what the source lacks. It downloads every image a post shows into `seed/blog/media/`, so nothing later needs the old site. It stops on markup it does not know rather than drop it.
2. `pnpm blog:import [--url <site>]` uploads the images to EmDash's media library and creates or updates each post, matched by slug, then publishes it. A rerun changes nothing that is current: EmDash knows an image it already holds by its hash, and an unchanged post is skipped. Locally it signs in through the dev bypass; anywhere else it needs `EMDASH_TOKEN`. The inventory wins: a rerun puts back any imported post edited in the admin since, so once posts are edited there, stop rerunning it.
3. `pnpm blog:verify [--url <site>]` checks every inventoried post on a running site: listed on the index, its old URL redirecting to it, its title and whole body word for word, its cover image, and every link on those pages.

No post on tavis.live shows a date or an author. The date each post shows is the creation time in its Webflow page id, which follows the old index's order; `seed/blog-inventory.json` lists that and everything else missing at the source.

Old links keep working: `/tavis-blog/<slug>` redirects to its post with a 301 (`public/_redirects`), and the index is at `/blog`, as it was.

A post or an index page that doesn't exist answers 404 with the site's 404 page. It has no file, so the request reaches the Worker, which has no route for it either.

The posts' images are served as uploaded, through the Worker, until launch (Launch, below).

### Importing into production

R2 must be enabled on the Cloudflare account and the `tavis-live-media` bucket created before EmDash can store the images. Then:

1. Build and deploy without the deploy's check for posts, since there are none yet: `pnpm build`, then `cf deploy --prebuilt`. Run setup at `/_emdash/admin`. Setup applies `seed/seed.json`, which creates the `posts` collection.
2. As an admin, create an API token under Settings › API tokens with the scopes `content:read`, `content:write`, `media:read`, `media:write` and `schema:read`. Writing a post's date needs an admin's or editor's token.
3. Run the import against the deployed site, deploy again so the blog is built from the imported posts, then run the check:

```bash
EMDASH_TOKEN=… pnpm blog:import --url https://<deployed host>
```

```bash
pnpm run deploy
```

```bash
pnpm blog:verify --url https://<deployed host>
```

## Editing

Tavis's staff work in the admin at `/_emdash/admin`. `docs/editing-guide.md` is their guide. They edit three collections, which `seed/seed.json` defines:

- **Blog posts** (`posts`), the blog.
- **Timetable** (`timetable`), one entry per form, `Form 1` to `Form 5`, each with a list of classes for every weekday: subject, tutor, start and end. The subjects and times are fixed lists in the seed.
- **Public holidays** (`holidays`), each a name and a date. The timetable shows a weekday holiday under its day, labelled the Malay way ("8 Mac"), and the live class cards on the home and tutor pages show no class on it.

`src/pages/online-tuition.astro` reads the timetable and holidays when the page is built (`src/lib/timetable-data.ts`) and hands them to the shared timetable grid through `TimetableContext`. A form with no published entry keeps its week from `timetable2027` in `src/lib/pages.ts`, and so does the whole grid while the collection is empty. The phone mock-up's upcoming class and the subject lists on other pages stay on `timetable2027`.

The admin hides the built-in pages the site doesn't use (`hiddenNavItems` in `astro.config.mjs`). They stay reachable by URL.

### Publishing rebuilds the site

The pages are built at deploy, so an edit reaches visitors only through a new build. `plugins/site-rebuild.ts` starts one: when anything is published, unpublished, deleted or restored, including a scheduled publish, it calls the Worker's Workers Builds deploy hook. Saving a draft doesn't. A build takes about two minutes on Workers Builds (2 min 11 s, 2 min 19 s and 1 min 49 s on 23 November 2026). A publish during a running build queues one more build, so the change still goes live, about four minutes after publishing; the staff guide promises about five. While one is still queued Cloudflare returns it instead of starting another, so a burst of edits costs one or two builds. Workers Builds' free plan allows 3,000 build minutes a month.

Set it up once, with access to the Cloudflare account and to the `tavis-sdn-bhd` GitHub organisation:

1. In Cloudflare, open **Workers & Pages › tavis-live-website › Settings › Builds** and connect the GitHub repository, branch `main`. Leave the build command empty and set the deploy command to `pnpm run deploy`. Cloudflare's defaults, `npx cf build` and `npx cf deploy --prebuilt`, fail: they run `astro build` without the `prebuild` script, so `src/ms` is never generated. The API token Workers Builds creates is enough: it reads the deployed D1 database the build needs.
2. Under **Deploy Hooks**, create a hook named `EmDash publish` for `main` and copy its URL.
3. In the admin, open **Plugins › site-rebuild › Settings**, paste the URL and save.
4. Publish any change and check that a build starts under the Worker's **Deployments**.

Without the URL the plugin logs a warning and does nothing. A build that fails tells nobody: the site just keeps its last version. When staff report a change that hasn't appeared, check the Worker's build history under **Deployments**. To be alerted instead, Workers Builds publishes build events through Event Subscriptions to a Queue a Worker reads (Cloudflare's docs, Workers Builds › Event subscriptions). Once the hook is set, every publish deploys `main`, so production must only ever be deployed from `main`: a `pnpm run deploy` from another branch is replaced at the next publish.

### Changing the collections

EmDash reads `seed/seed.json` only when a site is first set up. After changing a collection there, apply it to the deployed site:

```bash
EMDASH_TOKEN=… pnpm cms:schema --url https://<deployed host>
```

It creates what is missing, updates labels and select options, and sets the site's timezone to `Asia/Kuala_Lumpur`. The admin's date boxes read and write in that timezone, and EmDash's default is UTC, which would show every holiday a day early. It never deletes a field or changes a field's type, required or unique flag, since EmDash makes those a migration: it stops before writing anything and names the field, and you change it in the admin's **Content Types**. The token needs the `schema:read`, `schema:write`, `settings:read` and `settings:manage` scopes, so an admin's. Locally, `pnpm cms:schema` signs in through the dev bypass.

`pnpm cms:timetable` puts the transcribed 2027 timetable into EmDash. It only adds forms and holidays that are missing, so it never undoes an edit made in the admin. Its token needs `content:read` and `content:write`.

### Rolling this out to production

The build reads the `timetable` and `holidays` collections, and stops when they don't exist, so they come first:

1. `EMDASH_TOKEN=… pnpm cms:schema --url https://<deployed host>`, with `--dry-run` first to see what it will change.
2. `EMDASH_TOKEN=… pnpm cms:timetable --url https://<deployed host>`.
3. `pnpm run deploy`.
4. Set up Workers Builds and the deploy hook (above).

## Contact form

The footer form posts to EmDash's forms plugin. Submissions appear in the admin under **Forms › Submissions**. After setup, create the form once in the admin:

- Slug: `contact`
- Fields: `name` (text, required), `email` (email, required), `phone` (tel), `message` (textarea, required), `page` (hidden)
- Spam protection: honeypot

Add the addresses that should hear about new messages under the form's notification settings. Those emails need an email provider: EmDash sends through Cloudflare Email Sending, which only works once `tavis.live` is a zone on the Tavis account. Until then submissions are stored in the admin and sent to Google Sheets, but no email goes out. At launch, onboard `tavis.live` for Email Sending, add `cloudflareEmail({ from: "…@tavis.live" })` from `@emdash-cms/cloudflare` to the `plugins` in `astro.config.mjs`, and add a `send_email` binding named `EMAIL` to `cloudflare.config.ts`.

Before a submission reaches the plugin, `src/middleware.ts` applies two Cloudflare rate limits from `cloudflare.config.ts`: 3 a minute per visitor and 20 a minute across the site. It also checks the contact form's fields against the limits in `src/lib/enquiry.ts`, which the form's inputs use too. The plugin's submit route also answers other methods and a trailing slash, so the middleware refuses any method but POST, whatever the path's ending, and refuses a body over 16 KB or for any form but `contact`. A second form on the site would need adding there.

### Leads in Google Sheets

The form's **Webhook URL** setting posts every submission as JSON. `scripts/google-sheets-leads.gs` receives it and adds a row to a Google Sheet.

1. Create a Google Sheet in Tavis's Google account. Open **Extensions › Apps Script**.
2. Replace the editor's contents with `scripts/google-sheets-leads.gs`, and save.
3. Select **Deploy › New deployment**, type **Web app**. Set **Execute as** to *Me* and **Who has access** to *Anyone*. Deploy, allow access, and copy the web app URL.
4. In the EmDash admin, open **Forms › contact › Settings** and paste the URL into **Webhook URL**.
5. Send a test message from the site's footer. A row appears in the sheet within a few seconds.

The URL is the only key to the sheet, so keep it out of the repository. To be emailed about each new row, use the sheet's **Tools › Notification settings**.

An Apps Script web app answers every POST with HTTP 200 and a redirect to `script.googleusercontent.com`, whatever happened. So the plugin logs *Webhook was redirected* on every submission, which is expected here, and can't tell a rejected payload from a saved one. The sheet is the check: a submission without its row failed.

## Deploy

Deploys run through Cloudflare's `cf` CLI, configured by `cloudflare.config.ts`, which pins the Tavis-owned account (`Admin@tavis.live`). `cf` must be signed in to it: `cf auth whoami`. The Astro adapter (15, which builds with Cloudflare's Vite plugin v2) writes the Worker to `.cloudflare/output`, and `pnpm run deploy` builds and then uploads it with `cf deploy --prebuilt`. `pnpm types` regenerates the bindings' types in `.cloudflare/types`; `pnpm typecheck` runs it first. Locally, `pnpm dev` and `pnpm preview` keep D1 and R2 in `.cloudflare/state`.

`pnpm build` connects to the deployed D1 database to build the blog's pages, so it needs the network and the same `cf` sign-in. `cloudflare.config.ts` marks the `DB` binding remote, and `astro.config.mjs` allows remote bindings only for `astro build`. Left to the local database, the build would publish an empty blog: the pre-render Worker keeps a local database of its own, separate from the one `pnpm dev` fills. `pnpm run deploy` therefore stops before uploading when the build has no post pages (`scripts/blog/built.ts`). EmDash's start-up runs in the build too, against the deployed database. After an EmDash upgrade that means a build applies the new version's migrations there, so build an upgrade only when you are about to deploy it.

`pnpm preview` serves the built blog with a local media library, which doesn't hold the deployed posts' images, so their images are missing there.

Before the first deploy, turn on R2 for the account in the dashboard, then create the database and bucket the config names:

```bash
cf d1 create --name tavis-live-website
```

```bash
cf r2 buckets create --name tavis-live-media
```

```bash
pnpm run deploy
```

The adapter also binds `SESSION` (KV) and `IMAGES` (Cloudflare Images); `cf deploy --prebuilt --dry-run` lists every binding the Worker will get. The deploy attaches `www.tavis.live` and `tavis.live` (`domains` in `cloudflare.config.ts`); the `tavis.live` zone is in the same account, with every other record DNS only. `workersDev: true` keeps the `*.workers.dev` address, which a deploy turns off when the config leaves it out.

## Agents

What an AI agent can read, besides the pages themselves:

- **Each page as Markdown.** `pnpm build` ends with `scripts/agents/markdown.ts`, which writes each built page's `<main>` as Markdown beside it, with its title, description and address as front matter: `/about.md`, `/ms/rewards.md`, `/index.md` for the home page. `/get` and the 404 page have none. `public/_headers` serves them as `text/markdown` and keeps them out of search results.
- **Content negotiation on the home page.** `cloudflare.config.ts` sends `/` to the Worker before the static files (`runWorkerFirst`). `src/worker.ts` answers a request whose `Accept` header asks for `text/markdown` with `/index.md`, and anything else, a browser included, with the page. Both carry `Vary: Accept`. Other pages stay static files, so they answer only with HTML; their Markdown is at their `.md` address. Cloudflare's own Markdown for Agents would convert every page, but needs the zone on the Pro plan or above.
- **A Markdown 404.** A missing page asked for `text/markdown` gets a short Markdown page linking to `/llms.txt` and the sitemap, still with status 404.
- **`/llms.txt`** (`src/pages/llms.txt.ts`), in the llmstxt.org format: what Tavis is, when an agent should send someone here, and every page, tutor and post as Markdown, from the same data as the pages.
- **Structured data.** The Organization in `src/components/structured-data.tsx` has a description and `knowsAbout`, the products in the pages' own words.
- **`/contact`**, and `/privacy` and `/terms`, which redirect to the app's legal pages.

`pnpm test` runs the unit tests for the `Accept` header parsing, the Markdown conversion and the live class card's holidays. `pnpm site:check` checks all of the above on a running site.

## Monitoring

- **Visits and speed:** Cloudflare Web Analytics, in the dashboard under Analytics & Logs › Web Analytics (site `tavis.live`). `src/layouts/Ba.astro` loads its beacon on every page in production builds. It sets no cookies, and reports real visitors' Core Web Vitals by page.
- **Errors:** Workers Logs (`observability` in `cloudflare.config.ts`) keeps every request, exception and `console` line for three days, under Workers › tavis-live-website › Logs.
- **App installs:** the Google Play link carries `utm_source=tavis.live` (`links.googlePlay` in `src/lib/content.ts`), so Play Console counts installs from the site, the `/get` QR code included. The App Store link carries no campaign: App Store Connect counts one only with the team's provider token (`pt=`), which is in App Store Connect › App Analytics › Campaigns. Add `?pt=<token>&ct=website&mt=8` to `links.appStore` once Tavis provides it.

## Launch

`tavis.live` has served this Worker since 11 December 2026, and its pages no longer send `noindex` (only `/get` does, which only forwards phones to their store). What is left:

1. Remove `tavis.live` and `www.tavis.live` from the Webflow project's custom domains. Webflow hosts on Cloudflare, and until then it still holds the hostnames' certificate.
2. Submit both sitemaps in Google Search Console: `/sitemap.xml` (EmDash's, the blog's posts) and `/sitemap-pages.xml` (the site's pages in both languages). `public/robots.txt` names both. It is a static file, so it answers before EmDash's own `/robots.txt`, and the robots.txt box in the admin's SEO settings has no effect.
3. Set up form emails (Contact form, above).

The blog's images are resized: `image.domains` in `astro.config.mjs` lists `www.tavis.live`, so the build fetches each post's image from there and writes it at several widths as static files, and each post's share image as a JPEG at most 1200 px wide (`src/pages/blog/[slug].astro`). A phone no longer downloads the uploads (603 kB on average), and the images no longer pass through the Worker. The build needs `www.tavis.live` to serve this Worker.
