import type { APIRoute } from "astro";
import { links } from "@/lib/content";
import { postHref, postSlug, publishedPosts } from "@/lib/blog";
import { hasTwin, pathIn } from "@/lib/locale";
import { type PagePath, deckOf, defaultDesign, pageMeta, siteUrl } from "@/lib/site";
import { loadTimetable } from "@/lib/timetable-data";
import { roster, tutorHref } from "@/lib/tutors";
import { markdownPath } from "@/edge/markdown";

// The site for language models and agents, in the llms.txt format (https://llmstxt.org): what Tavis is, when an agent
// should send someone here, and every page as Markdown. Built with the site, like the sitemaps.
export const prerender = true;

/** A page's Markdown address, which scripts/agents/markdown.ts writes beside its HTML. */
const md = (path: string) => siteUrl + markdownPath(path);
const item = (name: string, path: string, note: string) => `- [${name}](${md(path)}): ${note}`;
const page = (path: PagePath) => item(pageMeta(path).title.replace(/ — Tavis$/, ""), path, pageMeta(path).description);

export const GET: APIRoute = async () => {
  const deck: PagePath[] = [...deckOf(defaultDesign).map((entry) => entry.href), "/contact"];
  const tutors = roster(await loadTimetable());
  const posts = await publishedPosts();

  const text = [
    "# Tavis",
    "",
    "> Tavis is a learning app for Form 1–5 secondary school students in Malaysia, run by Tavis Sdn. Bhd. in Kuala Lumpur. Students practise with free questions and Learning Cards aligned with Malaysia's curriculum, join live online tuition classes, and earn points they redeem for real rewards.",
    "",
    "Tavis has no public API, and nothing on this site books, buys or signs up on someone's behalf. An agent helps a person by sending them to the right page, to the app, or to the Tavis team. Each page listed here is Markdown; the same address without `.md` is the page as people see it. Asking https://www.tavis.live/ for `text/markdown` returns the home page as Markdown. The main pages and every tutor's page also have a Malay version under /ms; the blog is in English.",
    "",
    "## When to use Tavis",
    "",
    item("Practice questions and Learning Cards", "/question-universe", "a Form 1–5 student wants free practice questions with explanations, or short revision cards, for school or SPM preparation. Free in the app."),
    item("Online tuition", "/online-tuition", "a student or parent wants live online classes with experienced Malaysian teachers on weekday evenings, each one recorded to rewatch. Every plan covers all subjects for the student's form, from RM70 a month on the full-year plan or RM99 for a single month. The page has the plans and the timetable."),
    item("Tutors", "/tutors", "someone wants to know who teaches a subject, their credentials and when their classes run."),
    item("Rewards", "/rewards", "a student wants to know how points for practice, daily log-ins and classes turn into vouchers such as Foodpanda and KFC."),
    item("For parents", "/parents", "a parent is weighing Tavis for their child: what it costs, how classes work, student safety and the weekly progress report."),
    `- [Get the app](${siteUrl}/get): the person is ready to install Tavis. App Store: ${links.appStore}. Google Play: ${links.googlePlay}.`,
    item("Contact", "/contact", `a question the pages don't answer, such as class sizes. WhatsApp: ${links.whatsapp}. Email: ${links.emailLabel}.`),
    "",
    "## Pages",
    "",
    ...deck.map(page),
    "",
    "## Tutors",
    "",
    ...tutors.map((tutor) => item(tutor.name, tutorHref(tutor), `teaches ${tutor.subjects.join(", ")}.${tutor.credential ? ` ${tutor.credential}.` : ""}`)),
    "",
    "## Optional",
    "",
    ...deck.filter(hasTwin).map((path) => `- [${pageMeta(path).title.replace(/ — Tavis$/, "")}, in Malay](${md(pathIn("ms", path))})`),
    ...posts.map((post) => `- [${post.data.title}](${md(postHref(defaultDesign, postSlug(post)))}): from the blog.`),
    `- [Sitemap of every page](${siteUrl}/sitemap-pages.xml)`,
    "",
  ].join("\n");

  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
