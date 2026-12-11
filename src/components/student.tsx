/* The student avatars from the app's avatar shop. They are painted in the app's own style (generated to match the
   client's screenshots, then cut out and aligned in `public/assets/students/`), so they are raster art in an SVG
   frame: the frame keeps every look on one 200 × 512 canvas with the feet on one line, and `head` crops the same
   picture to a square portrait, so the tab bar and the home greeting never drift from the full figure. */

import variants from "@/lib/image-variants.json";

export type Look = "pink" | "green" | "blue";
/** The shop's hijab outfits: the sage one the student owns, and the colours still locked. */
export type HijabTone = "sage" | "olive" | "rose" | "grey" | "plum";

const art = "/assets/students";

const manifest: Readonly<Record<string, { readonly base: string; readonly widths: readonly number[] }>> = variants;

/** An SVG <image> takes no srcset, so each file gets one size. A full figure is drawn at most about 340 device pixels
    wide (the rewards hero on a 3x phone), so it gets its 512px variant, half the bytes of the 610px original; the
    heads and small copies are already smaller than any variant and stay as they are. */
function artUrl(file: string) {
  const url = `${art}/${file}.webp`;
  const entry = manifest[url];
  return entry?.widths.includes(512) ? `${entry.base}-512.webp` : url;
}

/** A player with no avatar: a plain figure in the current text colour. */
function Placeholder() {
  return (
    <g fill="currentColor">
      <ellipse cx="100" cy="128" rx="54" ry="58" />
      <path d="M58 214c0-12 14-18 42-18s42 6 42 18l8 150c0 8-6 14-14 14h-12l-4 112H96v-112h-8l-4 112H66l-4-112H54c-8 0-14-6-14-14Z" />
    </g>
  );
}

type StudentProps = {
  /** null draws the empty placeholder the app shows for a player without an avatar. */
  look: Look | null;
  /** Crop to a square portrait of the head (its own small file). */
  head?: boolean;
  /** Drawn small (a shop tile, the podium): a 160px-wide file instead of the full art. */
  small?: boolean;
  /** A small thumbnail of the hijab outfit in this colour, for the shop's tiles; the other looks ignore it. */
  tone?: HijabTone;
  /** Names the figure for screen readers; without it the drawing is decorative. */
  label?: string;
  className?: string;
};

export function Student({ look, head, small, tone, label, className }: StudentProps) {
  // The head is its own square crop; a small figure or a hijab colour, a 160 or 96px-wide copy of the same canvas
  const file = !look ? null : head ? `${look}-head` : look === "green" && tone ? `hijab-${tone}` : small ? `${look}-small` : look;
  return (
    <svg
      viewBox={head ? "10 10 180 180" : "0 0 200 512"}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={className}
    >
      {!file ? (
        <Placeholder />
      ) : head ? (
        <image href={artUrl(file)} x="10" y="10" width="180" height="180" />
      ) : (
        <image href={artUrl(file)} width="200" height="512" />
      )}
    </svg>
  );
}
