"use client";

import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useEffect, useSyncExternalStore } from "react";
import { Pause, Play } from "./icons";
import { isMotionPaused, reflectMotion, setMotionPaused, subscribeMotionPaused } from "./motion-state";
import { cx } from "./ui";
import { isVisitorIdle, subscribeVisitorIdle } from "./visitor-idle";

export function useMotionPaused() {
  return useSyncExternalStore(subscribeMotionPaused, isMotionPaused, () => false);
}

function useVisitorIdle() {
  return useSyncExternalStore(subscribeVisitorIdle, isVisitorIdle, () => false);
}

/**
 * Whether ambient loops (bobbing, waving, dropping coins, toasts) should rest:
 * the visitor prefers reduced motion, paused animations, or has stopped
 * interacting. One-shot feedback to something they just did may still play.
 */
export function useAmbientStill() {
  const reduce = usePrefersReducedMotion();
  const pausedNow = useMotionPaused();
  const idle = useVisitorIdle();
  return !!reduce || pausedNow || idle;
}

/** Mirrors the pause choice and visitor idleness onto <html> for CSS loops. Mounted once, by MotionProvider. */
export function useMotionAttributes() {
  useEffect(reflectMotion, []);
}

/** Site-wide "Pause animations" toggle; pressed while animations are paused. `iconOnly` draws it as a round icon
    button, its name kept for screen readers and shown on hover, showing play while paused. */
export function PauseMotionToggle({ className, iconOnly }: { className?: string; iconOnly?: boolean }) {
  const pausedNow = useMotionPaused();
  return (
    <button
      type="button"
      data-pause-motion
      aria-pressed={pausedNow}
      onClick={() => setMotionPaused(!pausedNow)}
      title={iconOnly ? "Pause animations" : undefined}
      className={cx(
        "group/pause tap rounded-full text-forest ring-1 ring-inset ring-forest/15 hover:bg-forest/[0.04] active:bg-forest/[0.06]",
        iconOnly ? "grid size-11 place-items-center" : "label inline-flex min-h-11 items-center gap-2 px-4",
        "aria-pressed:bg-forest aria-pressed:text-on-forest aria-pressed:ring-forest aria-pressed:hover:bg-forest-soft",
        className,
      )}
    >
      {/* Both glyphs are drawn and the pressed state picks one, so the state is the button's attribute alone. */}
      <Pause className={iconOnly ? "size-4 group-aria-pressed/pause:hidden" : "size-3"} />
      {iconOnly && <Play className="hidden size-4 group-aria-pressed/pause:block" />}
      {iconOnly ? <span className="sr-only">Pause animations</span> : "Pause animations"}
    </button>
  );
}
