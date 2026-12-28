import { browserClock } from "@/lib/browser-clock";
import { everyMinute, malaysiaMinutes, momentAt } from "@/lib/tonight";

export type ClassTimes = ReadonlyArray<readonly [day: number, end: number]>;

/** Hands `start` each item once a class of its is still to end today, now or on a later day the page stays open. */
export function onClassDay<T extends { classes: ClassTimes }>(items: readonly T[], start: (item: T) => void) {
  let left = items;
  const check = () => {
    const { day, minute } = momentAt(malaysiaMinutes(Date.now()));
    const due = left.filter(({ classes }) => classes.some(([d, end]) => d === day && minute < end));
    left = left.filter((item) => !due.includes(item));
    due.forEach(start);
  };
  check();
  everyMinute(check, browserClock);
}
