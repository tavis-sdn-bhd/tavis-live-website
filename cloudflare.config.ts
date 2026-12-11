import { bindings, defineConfig, exports, triggers } from "cf/config";

// The site's Worker: Astro renders the pages (src/worker.ts wraps EmDash's handler), EmDash keeps content in D1 and
// media in R2. Deploys to the Tavis-owned account.
export default defineConfig({
	accountId: "27640b0421c0fa25376a1892ad12f2d8",
	worker: {
		name: "tavis-live-website",
		// Every page names www.tavis.live as canonical.
		domains: ["www.tavis.live", "tavis.live"],
		// Kept on for the links sent before launch; its pages name www.tavis.live as canonical.
		workersDev: true,
		// Workers Logs: every request, exception and console line, searchable in the dashboard for three days.
		observability: {
			enabled: true,
		},
		// The home page alone reaches the Worker before its static file, so an agent asking for Markdown gets it
		// (src/worker.ts). Every other page stays a static file that costs no Worker request.
		assets: {
			runWorkerFirst: ["/"],
		},
		compatibilityDate: "2026-11-18",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "./src/worker.ts",
		// EmDash's maintenance cron.
		triggers: [
			triggers.scheduled({
				schedule: "* * * * *",
			}),
		],
		env: {
			// The build reads the deployed database, so the blog's pages are built from the posts published there.
			// Only the build: astro.config.mjs turns remote bindings off for dev and preview, which keep D1 locally.
			DB: bindings.d1({
				name: "tavis-live-website",
				// A remote connection finds the database by id, not by name.
				id: "7c0ffe16-7a0c-4239-b122-bec39b125150",
				dev: {
					remote: true,
				},
			}),
			MEDIA: bindings.r2({
				name: "tavis-live-media",
			}),
			// Co-editing rooms, one Durable Object per entry being edited.
			EMDASH_ROOMS: bindings.durableObject({
				worker: "tavis-live-website",
				exportName: "EmDashRoom",
			}),
			// Contact form submissions, per visitor and across the site (src/middleware.ts). Periods can only be 10 or 60 seconds.
			ENQUIRIES_PER_VISITOR: bindings.rateLimit({
				namespace: "1001",
				simple: {
					limit: 3,
					period: 60,
				},
			}),
			ENQUIRIES_SITE_WIDE: bindings.rateLimit({
				namespace: "1002",
				simple: {
					limit: 20,
					period: 60,
				},
			}),
		},
		exports: {
			EmDashRoom: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
