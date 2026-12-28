"use client";

import { useSyncExternalStore } from "react";
import { browserClock } from "./browser-clock";
import { everyMinute, malaysiaMinutes, momentAt, type Moment } from "./tonight";

/* The clock as a count of Malaysian minutes: a number, so React can compare snapshots, read on each minute. */
const subscribe = (tick: () => void) => everyMinute(tick, browserClock);
const readClock = () => malaysiaMinutes(Date.now());

/** The time in Kuala Lumpur, updated as each minute starts. Null until the browser has read it: static HTML can't know it. */
export function useMalaysiaNow(): Moment | null {
  const clock = useSyncExternalStore(subscribe, readClock, () => null);
  return clock === null ? null : momentAt(clock);
}
