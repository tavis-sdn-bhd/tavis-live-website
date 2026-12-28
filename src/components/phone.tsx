"use client";

import { Image } from "@/components/image";
import { useContext, useLayoutEffect, useRef, useState } from "react";
import { SlotContext } from "@/islands/slot";
import { appShots, type Screen } from "@/lib/content";
import { Device } from "./phone-app/device";
import { DEVICE } from "./phone-app/device-size";
import { AppScene } from "./phone-app/tavis-app";
import { cx } from "./ui";

/**
 * A moment of the Tavis app on a real-proportioned iPhone, scaled to its
 * column. The screen is a screenshot of the real app, or, where there is none
 * yet, the coded app frozen at `screen.scene`. The device is drawn at true
 * size and zoomed to the measured width; the box keeps the phone's ratio, so
 * nothing moves when the zoom lands. Resizing only updates a CSS variable, so
 * the screen never re-renders. A screenshot is in the server's HTML, unseen
 * until it is fitted; the coded app is heavier, so a box with no width (hidden
 * at this breakpoint) never mounts it at all. On a page with no React,
 * src/runtime/fit.ts does the fitting, and the coded app waits in a
 * <template>, which costs nothing until a box with a width asks for it.
 */
export function Phone({ screen, className }: { screen: Screen; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [sized, setSized] = useState(false);
  const still = useContext(SlotContext) !== null;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      if (!el.clientWidth) return;
      el.style.setProperty("--zoom", String(el.clientWidth / DEVICE.w));
      setSized(true);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scene = (
    // Tiny until fitted, so the full-size device can't widen the page meanwhile.
    <div inert className={cx("absolute left-0 top-0", !sized && "invisible")} style={{ zoom: "var(--zoom, 0.1)" }}>
      {"shot" in screen ? (
        <Device status={false}>
          <Image src={appShots[screen.shot]} alt="" width={851} height={1847} sizes="(min-width: 640px) 20rem, 60vw" className="absolute inset-0 size-full object-cover" />
        </Device>
      ) : (
        <AppScene scene={screen.scene} />
      )}
    </div>
  );

  return (
    <div ref={box} data-phone={"scene" in screen ? screen.scene : "shot"} role="img" aria-label={screen.alt} className={cx("relative select-none", className)} style={{ aspectRatio: `${DEVICE.w} / ${DEVICE.h}` }}>
      {(sized || "shot" in screen) && scene}
      {still && "scene" in screen && <template>{scene}</template>}
    </div>
  );
}
