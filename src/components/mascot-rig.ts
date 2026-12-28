import type { Easing } from "motion/react";
import { contains, points, type Point } from "./mascot-silhouette";

/**
 * Tavi's rig without React: the poses, the joints, the arms' outlines and light, and the loops each mood plays.
 * mascot.tsx draws from it, and tavis.live's page script moves the same drawing from it with no React on the page.
 */

export type Mood = "idle" | "wave" | "cheer" | "sad" | "think" | "swim" | "thumbs" | "go";

export type EyeState = "open" | "happy" | "wink" | "sad";
export type MouthShape = "grin" | "smile" | "frown" | "o";
/** The sheets' hands: a relaxed mitt, an open palm with the thumb out ("hi"), a fist, and a fist with the thumb up. */
export type Hand = "mitt" | "open" | "fist" | "thumb";

export type Pose = {
  eyes: readonly [left: EyeState, right: EyeState];
  mouth: MouthShape;
  /** Head tilt in degrees about the neck; positive turns clockwise. */
  tilt: number;
  /** Arm angles in degrees from hanging straight down; positive swings the hand toward screen left. */
  arms: readonly [left: number, right: number];
  hands: readonly [left: Hand, right: Hand];
  /** Yellow strokes by the raised hands. */
  burst: boolean;
};

/**
 * Each mood as one row. wave ("hi"), cheer ("yay"), thumbs ("you can do it") and go ("let's go") are the sheets' own
 * poses; sad, think and swim are drawn to match.
 */
export const poses: Record<Mood, Pose> = {
  idle: { eyes: ["open", "open"], mouth: "smile", tilt: 0, arms: [18, -18], hands: ["mitt", "mitt"], burst: false },
  // Raised beside the head, as in the sheets. Further over (162°) the arm crossed the face and its root ended, unlined,
  // on the white chin.
  wave: { eyes: ["open", "wink"], mouth: "grin", tilt: 4, arms: [136, -18], hands: ["open", "mitt"], burst: true },
  cheer: { eyes: ["happy", "happy"], mouth: "grin", tilt: 0, arms: [146, -146], hands: ["open", "open"], burst: true },
  sad: { eyes: ["sad", "sad"], mouth: "frown", tilt: -4, arms: [4, -4], hands: ["mitt", "mitt"], burst: false },
  // Hand to the cheek: "hmm".
  think: { eyes: ["open", "open"], mouth: "o", tilt: -5, arms: [18, -160], hands: ["mitt", "fist"], burst: false },
  swim: { eyes: ["open", "wink"], mouth: "grin", tilt: 0, arms: [58, -58], hands: ["open", "open"], burst: false },
  // Thumb up beside the face, the other hand on the hip.
  thumbs: { eyes: ["open", "wink"], mouth: "grin", tilt: 3, arms: [168, -26], hands: ["thumb", "mitt"], burst: true },
  // One fist up by the face, the other pumped at the chest.
  go: { eyes: ["open", "wink"], mouth: "grin", tilt: 2, arms: [150, 60], hands: ["fist", "fist"], burst: true },
};
/** The right arm when it holds a prop and its pose would let it hang: across the belly. */
export const HOLD = 18;
/**
 * Moods whose right hand is busy (at the face, or punching across the chest), recast for a full right hand: the
 * left hand takes the gesture, so Tavi never thinks with a flask against its face or swings it over the logo.
 */
export const holdingPoses: Partial<Record<Mood, Pick<Pose, "arms" | "hands" | "tilt">>> = {
  // The head leans into the hand, which also swings the white chin away from the raised arm's root.
  think: { arms: [176, HOLD], hands: ["fist", "fist"], tilt: 4 },
  // The free fist still goes up; the full one stays down rather than swing the prop across the belly logo.
  go: { arms: [150, HOLD], hands: ["fist", "fist"], tilt: 2 },
};

/* ── Joints ─────────────────────────────────────────────────────────────── */

export const joints = {
  neck: { x: 107, y: 180 },
  fin: { x: 172, y: 62 },
  tail: { x: 172, y: 242 },
  /**
   * On the body's sides, level with the jaw: the arm's root bulges a little past the side, as a shoulder. As high as
   * the sheets', so the short arm still lifts its hand to the eyes.
   */
  leftShoulder: { x: 34, y: 177 },
  rightShoulder: { x: 182, y: 177 },
  feet: { x: 115, y: 288 },
} satisfies Record<string, Point>;

/** Hand-arc lengths are kept from the long arm, so loops turn the short arm further, and quicker as a pendulum: T ∝ √L. */
export const ARC = 56 / Math.hypot(3.5, 35);

/* ── Outlines ── */

/**
 * A squat egg, widest low at the cheeks. Its underside hides in the body; on the left it lifts into a jaw that
 * ends above the resting arm, so the throat below is the body's and the arm passes in front of it.
 */
export const headShape =
  "M105 42 C155 42 194 72 201 110 C205 132 203 152 194 168 C176 188 150 194 108 194 C82 194 64 191 59 184 C56 178 55 172 50 169 C42 165 32 166 24 168 C14 154 9 132 13 110 C20 72 56 42 105 42Z";
/** A bean that tapers from under the head to two stubby legs. */
export const body =
  "M28 150 L190 150 C196 180 190 212 182 232 C178 242 176 252 176 262 C176 270 178 276 179 280 C181 285 178 288 173 288 L139 288 C135 288 133 285 133 281 C132 272 131 262 127 256 C121 251 111 251 104 256 C100 262 99 272 98 281 C98 285 96 288 92 288 L62 288 C57 288 54 285 56 280 C58 276 59 270 59 262 C58 252 54 244 47 236 C35 218 27 196 26 176 C25.5 168 26 158 28 150Z";

/**
 * One arm, hanging from its shoulder at (0,0), with +x toward the body. Proportioned on the sheets' relaxed arms:
 * about 1.4 times as long as it is wide (the first rig's was 2.6), so it ends at the hip rather than the crotch.
 * A thick root narrows a little, then swells into a round mitt wider than the wrist, tucked toward the body as a
 * slight bend.
 */
export const arm = {
  shine: "M-12 11 C-13 18 -13.2 24 -12.4 30",
  /** The shine on a raised arm, on the side that then faces up and out, toward the light. */
  raisedShine: "M12 11 C13 18 13.2 24 12.4 30",
  /** The mitt's centre: a held prop is drawn here. */
  hand: { x: 3.5, y: 35 },
};

/**
 * How raised an arm lifted `lift` degrees outward from hanging is: 0 to 80°, 1 from 105°, so a waving arm (136°,
 * swinging down to about 114°) stays raised through the whole wave. On a raised arm the light falls on the side
 * that was the inner one, and the hanging arm's shine, left on the side toward the face, ran beside the outline as a
 * second stripe.
 */
export const raisedBy = (lift: number) => Math.min(1, Math.max(0, (lift - 80) / 25));

/**
 * The whole limb's outline for each hand. Every outline runs the same commands (the outer side, five segments
 * round the hand, the inner side, the cap over the shoulder), so a change of hand morphs one into the next instead
 * of swapping drawings. `lines` are the creases inside the hand.
 */
export const hands: Record<Hand, { outline: string; lines: string }> = {
  mitt: {
    outline: "M-17 0 C-17 10 -16.5 16 -17 23 C-17.5 34 -13 50 4 50 C12 50 17 47 19.6 42 C21.6 38.5 22 32.5 21.5 27 C21 23 19 19 18 15 C17 10.5 16.8 5 17 0 C17 -10 -17 -10 -17 0Z",
    // Where the thumb meets the hand, on the side toward the body.
    lines: "M15 41.5 C18.5 39 20 35 19.3 30.5",
  },
  // Wider and flatter, palm out. Its thumb stands off the outer side, which faces up once the arm is lifted past
  // horizontal: at the face when raised (wave, cheer), upward when held out (swim), as in the sheets.
  open: {
    outline: "M-17 0 C-17 8 -17 14 -18 19 C-24 19.5 -29 22 -27.5 27.5 C-26 33 -22 37 -18.5 37 C-20 44 -16 56 -1 56 C9 56 15 52 18 46 C21 38 18.5 14 17 0 C17 -10 -17 -10 -17 0Z",
    lines: "M-18.5 37 C-16.3 34.5 -15.6 31 -16 27.5",
  },
  // A ball, smaller than the mitt: knuckles at the end and the thumb folded across them.
  fist: {
    outline: "M-17 0 C-17 10 -16.5 16 -17 23 C-17.5 33 -16 46 -6 49 C0 51 8 51 13 48.5 C18 46 21.5 41 21.5 35 C21.5 29 20 24 18.5 18 C17.5 13 16.8 6 17 0 C17 -10 -17 -10 -17 0Z",
    lines: "M-7 46.5 C-6 44 -6.3 41.5 -7.5 40 M1.5 48.5 C2.3 46 2 43.5 0.8 42 M19.5 31 C13 30.5 7 33 3.5 37.5",
  },
  // The full fist with a short, fat thumb standing off its end on the outer side, so the raised arm in `thumbs`
  // (168°) holds it up beside the face. Longer and thinner, it read as a pointing finger.
  thumb: {
    outline: "M-17 0 C-17 10 -16.5 16 -17 23 C-17.5 33 -16 44 -9.5 48.5 C-10.5 54 -9 62 -2.5 62 C3 62 4.5 55.5 3.5 50 C12 51.5 21.5 44 21.5 34 C21.5 24 16.8 9 17 0 C17 -10 -17 -10 -17 0Z",
    lines: "M-8 49 C-4.5 47.5 0 48 3.5 50 M11 49 C10.6 46.6 11 44.6 12.2 43",
  },
};
/** A stretch of an arm's side, in depths below the shoulder, over which its top outline fades in. */
export type Fade = { from: number; to: number };
/**
 * The top outline fades out over the arm's root, between these depths below the shoulder, so the joint shows no
 * line while the sides keep theirs almost to the shoulder. (A fade by radius left the root's sides unlined for 22
 * units, a smudge where a chubby arm crosses the white belly.)
 */
const shoulderFade: Fade = { from: 2, to: 9 };

/*
 * Armpits. Over the body each side of an arm has only its top outline, which shoulderFade starts 9 below the
 * shoulder. A side that runs off the body soon after has the ink behind the body to line it from there on, so the
 * stretch in between is a line drawn on into the body past the armpit: on an arm held out (swim at 58°) it is 7 to 24
 * units long and reads as a broken stroke. So a side that leaves the body before the hand stays unlined until it
 * leaves, and the armpit is the meeting of the arm's line and the body's, as in the sheets. A side that stays over
 * the body down to the hand (a hanging arm's inner side, a raised one over the face) is the arm in front of the body
 * and keeps its line.
 */

/**
 * The body and head, the parts an arm's root lies on. Eight samples per curve keep them within a fraction of a unit
 * of the drawn outline, at half the cost of the default, since every arm tests against them on every frame it moves.
 */
const bodyOutline = points(body, 8);
const headOutline = points(headShape, 8);

/** The head as it is drawn: turned `tilt` degrees about the neck, then dropped `drop` (Tavi's head sinks when sad). */
type HeadPose = { tilt: number; drop: number };

function onBody(p: Point, head: HeadPose): boolean {
  if (contains(bodyOutline, p)) return true;
  // Carry the point back through the head's drop and turn, into the head's own drawing.
  const r = (-head.tilt * Math.PI) / 180;
  const dx = p.x - joints.neck.x;
  const dy = p.y - head.drop - joints.neck.y;
  return contains(headOutline, { x: joints.neck.x + dx * Math.cos(r) - dy * Math.sin(r), y: joints.neck.y + dx * Math.sin(r) + dy * Math.cos(r) });
}

/**
 * Each hand's outline, both sides walked down from the shoulder, in the arm's own units: `outer` (x < 0) is the side
 * away from the body when the arm hangs, `inner` the side against it. Every outline starts at the outer side's root
 * and ends with the cap over the shoulder, which starts at the inner side's root.
 */
const sides = Object.fromEntries(
  (Object.keys(hands) as Hand[]).map((h) => {
    const outline = points(hands[h].outline);
    const outer: Point[] = [];
    for (const p of outline) {
      if (p.x >= 0) break;
      outer.push(p);
    }
    let capStart = 0;
    outline.forEach((p, i) => {
      if (p.x > 0 && p.y === 0) capStart = i;
    });
    const inner: Point[] = [];
    for (const p of outline.slice(0, capStart + 1).reverse()) {
      if (p.x <= 0) break;
      inner.push(p);
    }
    return [h, { outer, inner }];
  }),
) as Record<Hand, { outer: Point[]; inner: Point[] }>;

/**
 * A side that leaves the body this deep or shallower is an armpit, unlined until it leaves; one that leaves at
 * `ARMPIT.far` or deeper (round the hand) keeps shoulderFade. Between, the fade slides back, so an arm swinging down
 * draws its line in rather than snapping it on. A hanging arm's inner side leaves the body at 42 to 49, an arm held
 * out at 9 to 33.
 */
const ARMPIT = { near: 34, far: 41 } as const;

function sideFade(walk: readonly Point[], place: (p: Point) => Point, head: HeadPose): Fade {
  let deepest = 0;
  for (const p of walk) {
    if (!onBody(place(p), head)) {
      // From here on the ink behind the body draws the line, so the top outline comes in just past this point.
      const out = Math.max(deepest, p.y);
      const armpit = { from: out, to: out + 2 };
      const t = Math.min(1, Math.max(0, (deepest - ARMPIT.near) / (ARMPIT.far - ARMPIT.near)));
      return { from: armpit.from + (shoulderFade.from - armpit.from) * t, to: armpit.to + (shoulderFade.to - armpit.to) * t };
    }
    // The walk can double back (an open hand's thumb), so the fade must clear the deepest point on the body so far.
    deepest = Math.max(deepest, p.y);
  }
  return shoulderFade;
}

export type ArmFades = { outer: Fade; inner: Fade };

/** Where each side of an arm turned `deg` about `shoulder` and stretched by `s` takes up its top outline. */
export function armFades(hand: Hand, side: "left" | "right", shoulder: Point, deg: number, s: number, head: HeadPose): ArmFades {
  const mirror = side === "right" ? -1 : 1;
  const r = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(r), Math.sin(r)];
  // The arm's own transform: mirrored and thinned across, stretched along, turned, then set on the shoulder.
  const place = (p: Point): Point => {
    const x = (mirror * p.x) / Math.sqrt(s);
    const y = p.y * s;
    return { x: shoulder.x + x * cos - y * sin, y: shoulder.y + x * sin + y * cos };
  };
  return { outer: sideFade(sides[hand].outer, place, head), inner: sideFade(sides[hand].inner, place, head) };
}

/**
 * The arm's transform, inverted, as a `gradientTransform`: a gradient in the arm's own units then lands where the
 * body's light falls, so the arm is shaded as the body under it is and its unlined root shows no seam.
 */
export const armLight = (deg: number, shoulder: Point, scaleX: number, scaleY: number) =>
  `scale(${1 / scaleX} ${1 / scaleY}) rotate(${-deg}) translate(${-shoulder.x} ${-shoulder.y})`;


/* ── Loops ── */

export type Loop = { keyframes: number[]; duration: number; repeatDelay?: number; times?: readonly number[]; ease?: readonly Easing[] } | null;

/** Swimming is one stroke on a slow clock: a quick pull, then a long glide while the arms drift back out. It takes
    3.5 s, half a leg of the scenes' 7 s float, so Tavi strokes twice per drift and keeps time with the cast around
    it. The body and tail ride the same clock a beat behind the arms, as thrust follows the pull. */
export const stroke = {
  duration: 3.5,
  /** The pull ends 22% in; the glide takes the rest. */
  times: [0, 0.22, 1],
  ease: [[0.3, 0, 0.2, 1], "easeInOut"],
  lag: [0, 0.34, 1],
} as const satisfies { duration: number; times: readonly number[]; ease: readonly Easing[]; lag: readonly number[] };
const swimLoop = (amp: number): Loop => ({ keyframes: [0, amp, 0], duration: stroke.duration, times: stroke.times, ease: stroke.ease });

/**
 * How each arm swings about its pose in a mood. Cheer keeps the hop's timing and swim the stroke's; only the free wave
 * swings at the arm's own rate. A pull sweeps the arms down toward the body. A thumbs-up nudges the thumb at the
 * viewer now and then; "let's go" punches both fists in short beats, but not one that is `holding` a prop.
 */
export function swings(mood: Mood, holding: boolean): { left: Loop; right: Loop } {
  switch (mood) {
    case "wave":
      return { left: { keyframes: [0, -14 * ARC, 0], duration: 0.75 / Math.sqrt(ARC) }, right: null };
    case "cheer":
      return { left: { keyframes: [0, 10 * ARC, 0], ...hop }, right: { keyframes: [0, -10 * ARC, 0], ...hop } };
    case "swim":
      return { left: swimLoop(-12 * ARC), right: swimLoop(12 * ARC) };
    case "thumbs":
      return { left: { keyframes: [0, 5 * ARC, 0], duration: 0.5, repeatDelay: 1.4 }, right: null };
    case "go":
      return {
        left: { keyframes: [0, 9 * ARC, 0], duration: 0.42, repeatDelay: 0.18 },
        right: holding ? null : { keyframes: [0, 6 * ARC, 0], duration: 0.42, repeatDelay: 0.18 },
      };
    default:
      return { left: null, right: null };
  }
}

/** Cheering's hop: up and down, then a beat on the ground. */
export const hop = { duration: 0.62, repeatDelay: 0.22 } as const;
/** Breathing: the body swells from the feet while everything above it rises with the chest. */
export const breathing = { duration: 3.2, rise: -1.8, swell: 0.014 } as const;
