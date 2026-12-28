"use client";

import { Image } from "@/components/image";
import type { ReactNode } from "react";
import { appShots, type ShotScreen } from "@/lib/content";
import { cx } from "../ui";
import { Phone } from "../stageshow/phone";
import "../stageshow/stage.css";
import "./app-demos.css";

/*
  BA's app tiles: a screenshot of the real app on a phone, framed as Stageshow's phone-touch (a tile in the app's
  mint, the phone pinned a gutter from its top, centred, and running off the bottom), so every tile reads as one
  product.

  Stageshow's own Stage measures its box with React. These tiles never move, so each is drawn at both design sizes, a
  container query shows one, and src/runtime/fit.ts scales it to its box.
*/

/** The kit phone: a 402pt screen inside a 13pt band and glass each side. */
const SCREEN_W = 402;
const SCREEN_H = 874;
const EDGE = 13;

/** One composition: stage width, phone width, and the gutter over the phone. The whole screen shows. */
type Design = { w: number; phone: number; top: number };

const WIDE: Design = { w: 480, phone: 340, top: 40 };
const COMPACT: Design = { w: 358, phone: 290, top: 24 };

const heightOf = (d: Design) => Math.round(d.top + (SCREEN_H + EDGE) * (d.phone / (SCREEN_W + EDGE * 2)));

function Tile({ design: d, screen, className }: { design: Design; screen: ShotScreen; className: string }) {
  return (
    // The picture is lazy, so the size that isn't shown never loads one.
    <div data-fit={d.w} className={cx("relative w-full", className)} style={{ aspectRatio: `${d.w} / ${heightOf(d)}` }}>
      <div className="ss-stage" data-theme="light" style={{ width: d.w, height: heightOf(d), transform: "scale(var(--fit, 1))" }}>
        <Phone width={d.phone} status={false} className="ad-phone" data-chat-avoid style={{ top: d.top, left: (d.w - d.phone) / 2 }}>
          <div className="ad-app" aria-hidden="true">
            <Image src={appShots[screen.shot]} alt="" width={851} height={1847} sizes="(min-width: 480px) 340px, 290px" className="absolute inset-0 size-full object-cover" />
          </div>
        </Phone>
      </div>
    </div>
  );
}

export function AppShot({ screen, beside }: { screen: ShotScreen; beside?: ReactNode }) {
  return (
    <div className="ad relative mx-auto w-full max-w-[480px]" role="img" aria-label={screen.alt}>
      <div className="@container">
        <Tile design={WIDE} screen={screen} className="@max-[420px]:hidden" />
        <Tile design={COMPACT} screen={screen} className="@min-[420px]:hidden" />
      </div>
      {beside}
    </div>
  );
}
