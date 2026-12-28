import type { ClockHost } from "./tonight";

/** The browser's clock, for `everyMinute`. */
export const browserClock: ClockHost = {
  now: () => Date.now(),
  setTimeout: (run, ms) => window.setTimeout(run, ms),
  clearTimeout: (timer) => window.clearTimeout(timer),
  onReturn: (run) => {
    const shown = () => {
      if (document.visibilityState === "visible") run();
    };
    // A tab brought to the front, and a page restored from the back/forward cache, which pageshow alone reports.
    document.addEventListener("visibilitychange", shown);
    window.addEventListener("pageshow", run);
    return () => {
      document.removeEventListener("visibilitychange", shown);
      window.removeEventListener("pageshow", run);
    };
  },
};
