import handler, {
	createScheduledHandler,
	EmDashRoom,
	EmDashRoomSite,
	PluginBridge,
} from "@emdash-cms/cloudflare/worker";
import { markdownPath, markdownType, negotiate, notAcceptableText, notFoundMarkdown } from "./edge/markdown";
import { secured } from "./edge/security";
import { siteUrl } from "./lib/site";

export { EmDashRoom, EmDashRoomSite, PluginBridge };

/** The Worker's bindings, and the static files the Astro adapter binds as ASSETS. */
type WorkerEnv = Env & { ASSETS: Fetcher };

/** A response that differs by the request's Accept header, marked so caches keep the HTML and Markdown apart. */
function negotiated(response: Response): Response {
	const copy = secured(response);
	copy.headers.append("Vary", "Accept");
	return copy;
}

function text(request: Request, body: BodyInit, status: number, type: string, cache: string): Response {
	return negotiated(new Response(request.method === "HEAD" ? null : body, { status, headers: { "Content-Type": type, "Cache-Control": cache } }));
}

/** The home page, which cloudflare.config.ts routes here before the static files: its Markdown for an agent that
    asks for it, the pre-rendered page for anyone else, and 406 for a request that accepts neither. */
async function home(request: Request, env: WorkerEnv): Promise<Response> {
	const accept = request.headers.get("Accept");
	const form = negotiate(accept);
	if (form === "markdown") {
		const file = await env.ASSETS.fetch(new URL(markdownPath("/"), request.url));
		if (file.ok) return text(request, file.body ?? "", 200, markdownType, "public, max-age=0, must-revalidate");
	}
	if (form === null) return text(request, notAcceptableText(accept ?? ""), 406, "text/plain; charset=utf-8", "no-store");
	return negotiated(await env.ASSETS.fetch(request));
}

export default {
	...handler,
	async fetch(request, env, ctx) {
		const { pathname } = new URL(request.url);
		const readable = request.method === "GET" || request.method === "HEAD";
		if (readable && pathname === "/") return home(request, env);
		const response = await handler.fetch(request, env, ctx);
		// A page that doesn't exist. EmDash's admin and API answer for themselves.
		if (response.status === 404 && readable && !pathname.startsWith("/_emdash/")) {
			if (negotiate(request.headers.get("Accept")) === "markdown") return text(request, notFoundMarkdown(pathname, siteUrl), 404, markdownType, "public, max-age=0, must-revalidate");
			const page = new Response(response.body, response);
			page.headers.append("Vary", "Accept");
			return page;
		}
		return response;
	},
	scheduled: createScheduledHandler(),
} satisfies ExportedHandler<WorkerEnv>;
