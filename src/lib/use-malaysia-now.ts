"use client";

import { useSyncExternalStore } from "react";
import { everyMinute, malaysiaNow, type ClockHost, type Moment } from "./tonight";

const browser: ClockHost = {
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

/* The clock as minutes into the Malaysian week: a number, so React can compare snapshots, read on each minute. */
const subscribe = (tick: () => void) => everyMinute(tick, browser);
const readClock = () => {
  const { day, minute } = malaysiaNow();
  return day * 1440 + minute;
};

/** The time in Kuala Lumpur, updated as each minute starts. Null until the browser has read it: static HTML can't know it. */
export function useMalaysiaNow(): Moment | null {
  const clock = useSyncExternalStore(subscribe, readClock, () => null);
  return clock === null ? null : { day: Math.floor(clock / 1440), minute: clock % 1440 };
}
