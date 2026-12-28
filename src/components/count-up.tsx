"use client";

import { useEffect, useRef } from "react";
import { countText, countWhenSeen } from "./count-to";

/**
 * Server HTML carries the real number (no-JS and crawlers see it). Once
 * hydrated, an off-screen counter resets to 0 and counts up on first view,
 * landing with the 0.9s reveal around it. Screen readers only ever get the
 * final value; the counting digits are hidden from them.
 */
export function CountUp({ value, suffix = "", className }: { value: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => (ref.current ? countWhenSeen(ref.current, value, suffix) : undefined), [value, suffix]);

  // Stats are tabular mono, so the final number's length in `ch` holds the width and counting never shifts the layout.
  const final = countText(value, suffix);
  return (
    <span className={className}>
      <span className="sr-only">{final}</span>
      <span ref={ref} aria-hidden="true" data-count={value} data-suffix={suffix} className="inline-block" style={{ minWidth: `${final.length}ch` }}>
        {final}
      </span>
    </span>
  );
}
