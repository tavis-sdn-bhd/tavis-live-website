"use client";

import { useEffect, useRef, type HTMLAttributes } from "react";
import { playScene, type Intro } from "./scene-play";

/**
 * A drawn scene, Duolingo's way: it acts out a short intro once, then settles. Its pieces carry the `scene-*` intro
 * classes from globals.css, which only run under `data-scene="armed"` (held on the first frame) or `"play"`.
 *
 * - `intro="view"`: a scene below the fold is armed after hydration and plays when a third of it is on screen. One
 *   already on screen at hydration, and every scene with no JS, reduced motion or paused animations, rests on its
 *   last frame instead, so nothing that was painted ever disappears.
 * - `intro="load"`: a hero, which plays from the server HTML on first paint.
 *
 * Either way, its endless loops (floating pieces, a bouncing bubble, a pulsing dot) only run while it is on screen.
 * Intros move transforms and opacity only, so the scene holds its final size throughout.
 */
export function Scene({ intro = "view", children, ...props }: HTMLAttributes<HTMLDivElement> & { intro?: Intro }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return ref.current ? playScene(ref.current, intro) : undefined;
  }, [intro]);

  return (
    <div ref={ref} data-scene={intro === "load" ? "play" : "rest"} data-intro={intro} {...props}>
      {children}
    </div>
  );
}
