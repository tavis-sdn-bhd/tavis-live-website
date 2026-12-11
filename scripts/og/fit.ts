import fontkit from "@pdf-lib/fontkit";
import { plain } from "@/og/cards";

/*
 * Sets a card's headline from Figtree Black's real glyph advances, so no line runs past the column into the art and
 * no word is stranded. The copy's no-break spaces ("Form 1–5", "we made it") hold: lines break only at ordinary spaces.
 */

export type Row = { text: string; accent: boolean };

type Measure = (text: string, size: number) => number;

export function measurer(font: Buffer, tracking: number): Measure {
  const face = fontkit.create(font);
  return (text, size) => {
    const run = plain(text);
    return (face.layout(run).advanceWidth / face.unitsPerEm) * size + tracking * Math.max(0, [...run].length - 1);
  };
}

/** A paragraph in `lines` lines whose widest is as narrow as it can be, or null if it won't fit or a line would be stray. */
function balance(text: string, lines: number, size: number, column: number, measure: Measure): string[] | null {
  const words = text.split(" ");
  if (lines > words.length) return null;
  const splits = (start: number, left: number): string[][] =>
    left === 1
      ? [[words.slice(start).join(" ")]]
      : Array.from({ length: words.length - left - start + 1 }, (_, i) => start + i + 1).flatMap((end) =>
          splits(end, left - 1).map((rest) => [words.slice(start, end).join(" "), ...rest]),
        );
  const widest = (split: string[]) => Math.max(...split.map((line) => measure(line, size)));
  const best = splits(0, lines).reduce((a, b) => (widest(b) < widest(a) ? b : a));
  // A line under half the widest ("Get" over "rewarded.") reads as a stray word, not a break.
  const narrowest = Math.min(...best.map((line) => measure(line, size)));
  return widest(best) <= column && narrowest >= widest(best) / 2 ? best : null;
}

/**
 * The headline's size and rows. Each paragraph sets on one line where it fits and otherwise breaks in two (or three)
 * balanced lines. Among the sizes whose rows fit `room`, the largest wins, less 7px for every line a break adds, so a
 * headline breaks only when that buys it real size in a small chat preview. Four rows crowd the logo and the button,
 * so three or fewer win whenever any fits.
 */
export function fitHeadline(paragraphs: Row[], { column, room, leading, measure }: { column: number; room: number; leading: number; measure: Measure }) {
  const layout = (size: number, maxLines: number) => {
    const rows: Row[] = [];
    for (const p of paragraphs) {
      if (measure(p.text, size) <= column) {
        rows.push(p);
        continue;
      }
      const split = Array.from({ length: maxLines - 1 }, (_, i) => balance(p.text, i + 2, size, column, measure)).find(Boolean);
      if (!split) return null;
      rows.push(...split.map((text) => ({ text, accent: p.accent })));
    }
    return rows.length * size * leading <= room ? { size, rows } : null;
  };
  const score = (set: { size: number; rows: Row[] }) => set.size - 7 * (set.rows.length - paragraphs.length);
  const sets = [2, 3].flatMap((maxLines) => Array.from({ length: 23 }, (_, i) => layout(92 - 2 * i, maxLines))).filter((set) => set !== null);
  const roomy = sets.filter((set) => set.rows.length <= 3);
  const best = (roomy.length ? roomy : sets).sort((a, b) => score(b) - score(a) || a.rows.length - b.rows.length)[0];
  if (!best) throw new Error(`Headline does not fit a share card: ${paragraphs.map((p) => p.text).join(" / ")}`);
  return best;
}
