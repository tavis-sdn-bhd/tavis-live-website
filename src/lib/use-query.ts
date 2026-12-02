"use client";

import { useSyncExternalStore } from "react";

/* The page's query string as state, with no router: the BA page is a static export here and an Astro island in the
   port, and both read and write `location` the same way. history.pushState and replaceState fire no event, so writes
   here tell the subscribers themselves. */
const listeners = new Set<() => void>();

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("popstate", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("popstate", notify);
  };
}

const read = () => window.location.search;

/** The query string's parameters. Null until hydrated: the static HTML is the page with no query. */
export function useQuery(): URLSearchParams | null {
  const search = useSyncExternalStore(subscribe, read, () => null);
  return search === null ? null : new URLSearchParams(search);
}

/**
 * Sets parameters (null removes one) and keeps the rest. `push` adds a history entry, so Back undoes the change;
 * otherwise the current entry is replaced, so a filter is in the address to share without filling the history.
 */
export function setQuery(changes: Record<string, string | null>, { push = false } = {}) {
  const params = new URLSearchParams(window.location.search);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null) params.delete(name);
    else params.set(name, value);
  }
  const query = params.toString();
  const url = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
  if (push) window.history.pushState(window.history.state, "", url);
  else window.history.replaceState(window.history.state, "", url);
  for (const notify of listeners) notify();
}
