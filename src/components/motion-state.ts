import { isVisitorIdle, subscribeVisitorIdle } from "./visitor-idle";

/* What decides whether the page may move, without React: motion-pause.tsx has the hooks and the toggle, and tavis.live's
   page script reads the same state, so a page's islands and its static parts pause together. */

/**
 * The visitor's "Pause animations" choice (WCAG 2.2.2). Persisted per browser
 * and mirrored on <html> so CSS loops can stop too: `data-motion="paused"`.
 */
const KEY = "tavis:motion";

let paused: boolean | null = null;
const listeners = new Set<() => void>();

function load() {
  try {
    return window.localStorage.getItem(KEY) === "paused";
  } catch {
    return false;
  }
}

export function isMotionPaused() {
  paused ??= load();
  return paused;
}

function commit(next: boolean) {
  paused = next;
  listeners.forEach((l) => l());
}

function onStorage(e: StorageEvent) {
  if (e.key === KEY) commit(e.newValue === "paused");
}

export function subscribeMotionPaused(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function setMotionPaused(next: boolean) {
  try {
    if (next) window.localStorage.setItem(KEY, "paused");
    else window.localStorage.removeItem(KEY);
  } catch {
    // Storage blocked (private mode, policy): the choice still holds for this page.
  }
  commit(next);
}

/**
 * Mirrors the pause choice and visitor idleness onto <html> for CSS loops: `data-motion="paused"` and
 * `data-visitor="idle"`. Returns how to stop.
 */
export function reflectMotion() {
  const html = document.documentElement;
  const reflect = () => {
    if (isMotionPaused()) html.dataset.motion = "paused";
    else delete html.dataset.motion;
    if (isVisitorIdle()) html.dataset.visitor = "idle";
    else delete html.dataset.visitor;
  };
  reflect();
  const stopPaused = subscribeMotionPaused(reflect);
  const stopIdle = subscribeVisitorIdle(reflect);
  return () => {
    stopPaused();
    stopIdle();
  };
}
