"use client";

import { animate, motion, useInView, useMotionValue, useMotionValueEvent, useSpring, useTransform, useVelocity, type MotionValue, type SpringOptions } from "motion/react";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { OutfitBack, OutfitBody, OutfitHead, OutfitStraps, Prop, StrapBand, outfitHasProp, outfitHasSleeves, outfitHasStraps, propTurnsWithHand, type Outfit } from "./mascot-outfits";
import { C, LINE, inked, logo, outlined } from "./mascot-palette";
import {
  HOLD, arm, armFades, armLight, body, breathing, hands, headShape, holdingPoses, hop, joints, poses, raisedBy, stroke, swings,
  type ArmFades, type EyeState, type Fade, type Hand, type Loop, type Mood, type MouthShape,
} from "./mascot-rig";
import type { Point } from "./mascot-silhouette";
import { cx } from "./ui";
import { easeOutExpo, playful, standard } from "./motion";
import { useAmbientStill, useMotionPaused } from "./motion-pause";

export type { Mood } from "./mascot-rig";
export type { Outfit } from "./mascot-outfits";

/**
 * Tavi, the Tavis dolphin, redrawn in code from the client's Tavvy character sheets: a squat egg of a head on a
 * bean body that tapers to stubby legs, with the face low and to the left.
 *
 * Built as a rig, not a set of drawings. Each arm is one limb that turns about a shoulder on the body's side, below
 * the jaw, and changing mood swings it there on a spring. The arm's outline is drawn twice: once behind the body,
 * so its outer edge runs on into the body's outline at any angle, and once on top, fading out toward the shoulder,
 * so the arm reads against the face and belly while the joint itself shows no line (as in the sheets). A held prop
 * rides in the hand and stays upright (the diploma, a roll through the fist, turns with it). The head tilts about the neck, the fin follows a beat late, the tail sways,
 * and the body breathes with the feet planted. One light source shades every mint part, so parts that move over
 * each other match.
 */

/**
 * How many Tavis are on screen, not counting the roaming companion. There is
 * one Tavi, so the companion steps aside whenever another one is visible.
 */
let onStage = 0;
const stageListeners = new Set<() => void>();
function enterStage() {
  onStage += 1;
  stageListeners.forEach((l) => l());
  return () => {
    onStage -= 1;
    stageListeners.forEach((l) => l());
  };
}
function subscribeStage(listener: () => void) {
  stageListeners.add(listener);
  return () => stageListeners.delete(listener);
}
export function useTaviOnStage() {
  return useSyncExternalStore(subscribeStage, () => onStage > 0, () => false);
}

const THINK_GAZE = { x: -3, y: -3 };

/**
 * The box runs from x −17 (where the first, longer arms' cheering hand reached) to the tail tip (x 264) at the old
 * 260:300 aspect, so callers' layouts keep their shape and renders that clip to the viewBox (the port's OG cards)
 * lose nothing. Swimming arms reach past it; browsers draw the overflow.
 */
const VIEWBOX = "-17 -25 288 332.3";
/** Mirrors the drawing about the box's centre line (x 127). */
const MIRROR = "translate(254 0) scale(-1 1)";
/** Turns the belly logo back about its own centre line (x 99.5), so a mirrored Tavi's logo still reads. */
const LOGO_UNMIRROR = "translate(199 0) scale(-1 1)";

/** How far round each shoulder a strap lies over the arm: past the arm's half-width (17), short of the hand (35 down). */
const SHOULDER = 21;

/** A CSS transform pivot in drawing units: it resolves in the part's own coordinates (checked in Chrome). */
const at = (p: Point) => ({ originX: `${p.x}px`, originY: `${p.y}px`, transformBox: "view-box" }) as const;
/**
 * The same turn as an SVG attribute. In a browser the animated CSS transform overrides it. resvg can't read CSS
 * turns, so the port's OG cards strip them and draw each pose from this.
 */
const rot = (deg: number, p: Point) => `rotate(${deg} ${p.x} ${p.y})`;

/**
 * The arm is a damped rotor about its shoulder. The short arm keeps less of its mass far from the joint, so its
 * moment of inertia is about 0.6 of the long one's (mass 0.9 → 0.55): with the same stiffness it swings quicker,
 * ω = √(k/m) ≈ 17.6 rad/s. Damping ratio ζ = c / 2√(km) ≈ 0.67 lets a pose change overshoot about 6%: on the
 * largest upward swing (sad to thumbs, 164°) that is 10°, which leaves the raised thumb's tip about 24 units from
 * the eye's centre (ζ ≈ 0.62 let it graze the eye).
 */
const armSpring: SpringOptions = { stiffness: 170, damping: 13, mass: 0.55 };
/**
 * Flesh on the arm: a fast swing stretches it along its length (the centripetal pull grows with ω², so
 * `stretchPerOmega2` is per rad²/s²) and it thins to keep its volume, then the stretch rings out on an underdamped
 * spring (ζ ≈ 0.47), the jiggle that makes a chubby arm read as soft.
 */
const flesh = { stretchPerOmega2: 0.0003, maxStretch: 0.1, spring: { stiffness: 420, damping: 13.5, mass: 0.47 } satisfies SpringOptions };
const headSpring: SpringOptions = { stiffness: 220, damping: 18 };
/** Softer and bouncier than the head, so the fin lags and settles after it. */
const finSpring: SpringOptions = { stiffness: 120, damping: 7 };

/**
 * How far an arm turning at `angle` is stretched by its own swing: 1 at rest, up to 1 + `flesh.maxStretch`.
 * With reduced motion it stays 1.
 */
function useFlesh(angle: MotionValue<number>, reduce: boolean) {
  const speed = useVelocity(angle);
  const pull = useTransform(speed, (v) => (reduce ? 1 : 1 + Math.min(flesh.maxStretch, flesh.stretchPerOmega2 * ((v * Math.PI) / 180) ** 2)));
  return useSpring(pull, flesh.spring);
}

/** A spring that follows `target`; with reduced motion it jumps. */
function useSprung(target: number, options: SpringOptions, reduce: boolean) {
  const value = useSpring(target, options);
  useEffect(() => {
    if (reduce) value.jump(target);
    else value.set(target);
  }, [target, reduce, value]);
  return value;
}

type Props = {
  mood?: Mood;
  /** Eyes follow the pointer. */
  follow?: boolean;
  className?: string;
  title?: string;
  /** Pure ornament: hidden from assistive tech. */
  decorative?: boolean;
  /** What Tavi is wearing. Props are held in the right hand. */
  outfit?: Outfit;
  /** Pins the eyes to an offset (about ±3.5 per axis), overriding `follow`. */
  look?: { x: number; y: number };
  /** The scroll companion: doesn't count as Tavi being on stage. */
  roaming?: boolean;
  /** Which way Tavi faces. The drawing faces left; `right` mirrors it, with the belly logo turned back to read. */
  facing?: "left" | "right";
};

function useBlink(enabled: boolean) {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let wait: number;
    let open: number;
    const loop = () => {
      wait = window.setTimeout(() => {
        setClosed(true);
        open = window.setTimeout(() => setClosed(false), 130);
        loop();
      }, 2600 + Math.random() * 2600);
    };
    loop();
    return () => {
      window.clearTimeout(wait);
      window.clearTimeout(open);
      setClosed(false);
    };
  }, [enabled]);
  return closed;
}

type Gaze = { x: MotionValue<number>; y: MotionValue<number> };

/**
 * Eye offset as springs. Pointer moves write motion values directly, so
 * following the cursor never re-renders the SVG. `fixed` pins the gaze
 * (e.g. looking up while thinking).
 */
/** `flip` is -1 when the drawing is mirrored: the eyes move in drawing units, so screen x runs backwards there. With
    reduced motion the eyes go straight to where they look, as the arms and head jump in `useSprung`. */
function useGaze(follow: boolean, ref: RefObject<SVGSVGElement | null>, fixed: { x: number; y: number } | null, flip: 1 | -1, reduce: boolean): Gaze {
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  // Eyes chase a moving pointer, so they land without overshoot: a bouncy spring reads as jitter.
  const x = useSpring(tx, standard);
  const y = useSpring(ty, standard);

  useEffect(() => {
    if (fixed) {
      tx.set(fixed.x * flip);
      ty.set(fixed.y);
      return;
    }
    tx.set(0);
    ty.set(0);
    if (!follow) return;
    let rect: DOMRect | null = null;
    const invalidate = () => (rect = null);
    const onMove = (e: PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      rect ??= el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width * 0.4);
      const dy = e.clientY - (rect.top + rect.height * 0.43);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260);
      tx.set((dx / d) * 3.4 * k * flip);
      ty.set((dy / d) * 2.8 * k);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", invalidate, { passive: true });
    window.addEventListener("resize", invalidate);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", invalidate);
      window.removeEventListener("resize", invalidate);
    };
  }, [follow, ref, fixed?.x, fixed?.y, flip, tx, ty]);

  return reduce ? { x: tx, y: ty } : { x, y };
}

/* ── Shapes ─────────────────────────────────────────────────────────────── */

/** The head's outline stops where the jaw meets the shoulders; the arms and body carry it on from there. */
const headEdge = "M23.5 169 C14 154 9 132 13 110 C20 72 56 42 105 42 C155 42 194 72 201 110 C205 132 203 152 194 168";
/**
 * White muzzle and chin, running on into the belly. It keeps more than an arm's half-width (21 units) off both
 * shoulders, so the arm's root, which has no outline, always lies on mint.
 */
const faceWhite =
  "M21 141 C28 135 44 133 55 136.5 C58 142 62 145 67 144 C88 139 112 140 130 149 C135 148.5 139 146.5 141 143.5 C150 140 156 139 162 141 C166 152 160 166 158 176 C157.5 182 157.5 188 158 194 L62 194 C59 190 57 184 56 178 C55.5 172 54.5 168 52 163.5 C48 157 38 152 21 141Z";
const fin = "M114 52 C126 36 146 22 166 17 C174 15 178 19 176 27 C173 38 172 52 176 68Z";
/**
 * The near side stays mint round the left shoulder, as the chin does, and the belly widens below it. The far side
 * stays mint round the right shoulder, then sweeps out over the hip to the body's edge, so both legs are white, as in
 * the sheets.
 */
const belly =
  "M54 150 L158 150 C158 168 157 186 159 200 C161 214 170 226 182 232 C178 242 176 252 176 262 C176 270 178 276 179 280 C181 285 178 288 173 288 L139 288 C135 288 133 285 133 281 C132 272 131 262 127 256 C121 251 111 251 104 256 C100 262 99 272 98 281 C98 285 96 288 92 288 L62 288 C57 288 54 285 56 280 C58 276 59 270 59 262 C58 252 54 244 48 237 C44 228 45 214 48 204 C51 194 54.5 184 55 175 C55.2 168 54.6 158 54 150Z";
const soles = "M56 280 C54 285 57 288 62 288 L92 288 C96 288 98 285 98 281 C86 276 68 276 56 280Z M133 281 C133 285 135 288 139 288 L173 288 C178 288 181 285 179 280 C166 276 145 276 133 281Z";
const tail =
  "M166 228 C182 230 196 226 205 216 C206 204 214 194 228 190 C232 189 235 189 236 191 C236 201 232 211 227 219 C239 216 252 220 260 228 C265 234 259 243 248 247 C236 253 222 252 212 247 C200 251 186 254 174 253 L164 250Z";

/**
 * The fingers of a fist that holds something, drawn over the prop so it sits in the hand rather than on it. The
 * top edge is where they close over the prop; the rest follows the fist's own outline.
 */
const fingers = {
  outline: "M-15.5 33 C-9 30 12 29.5 20.8 33 C21.8 40.5 18 46 13 48.5 C8 51 0 51 -6 49 C-13 46.5 -16 40 -15.5 33Z",
  lines: "M-6 48.6 C-5.2 45.5 -5.4 42.5 -6.6 40 M3.8 50 C4.5 47 4.4 44 3.2 41.5",
};
/** A sleeve covers the arm down to here: above every hand's thumb, so it fits whichever hand is showing. */
const SLEEVE = 17;
const cuff = "M-17 16.6 C-7 19.8 8 19.8 18 16.6";
const handMorph = { duration: 0.16, ease: easeOutExpo } as const;
/** The right hand, which holds props: the right arm is the left one mirrored. */
const grip = { x: -arm.hand.x, y: arm.hand.y };
/* ── Face ───────────────────────────────────────────────────────────────── */

const eyes = { left: { x: 56, y: 118 }, right: { x: 142, y: 122 } } as const;

function Eye({ x, y, state, closed, gaze, side }: { x: number; y: number; state: EyeState; closed: boolean; gaze: Gaze; side: "left" | "right" }) {
  if (state === "happy") {
    return <path d={`M${x - 10} ${y + 3.5} Q${x} ${y - 11.5} ${x + 10} ${y + 3.5}`} fill="none" stroke={C.eye} strokeWidth={4.6} strokeLinecap="round" />;
  }
  if (state === "wink") {
    return (
      <path
        d={`M${x + 9} ${y - 7.5} Q${x - 3} ${y - 3} ${x - 11} ${y + 2} Q${x - 2} ${y + 5} ${x + 10.5} ${y + 9}`}
        fill="none"
        stroke={C.eye}
        strokeWidth={4.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  // A worried brow: its inner end, toward the beak, sits higher.
  const brow = side === "left" ? `M${x - 11} ${y - 14} L${x + 9} ${y - 20}` : `M${x - 9} ${y - 20} L${x + 11} ${y - 14}`;
  return (
    <>
      <motion.g data-part="gaze" style={{ x: gaze.x, y: gaze.y }}>
        <motion.g data-part="lids" animate={{ scaleY: closed ? 0.08 : 1 }} transition={{ duration: 0.08, ease: easeOutExpo }}>
          <ellipse cx={x} cy={y} rx={10} ry={11.8} fill={C.eye} />
          <circle cx={x - 3} cy={y - 5.2} r={3.9} fill={C.white} />
          <circle cx={x + 3.6} cy={y + 5.4} r={1.6} fill={C.white} opacity={0.85} />
        </motion.g>
      </motion.g>
      {state === "sad" && <path d={brow} fill="none" stroke={C.crease} strokeWidth={3.4} strokeLinecap="round" />}
    </>
  );
}

const mouthTop = "M67 144 C88 139 112 140 130 149";
/** Open mouths share one structure, so a change of mood opens or closes the mouth instead of swapping it. */
const openMouths = {
  grin: {
    lip: `${mouthTop} C127 166 113 178 97 178 C80 178 69 163 67 144Z`,
    tongue: "M75 164 C84 153 112 152 122 163 C116 173 107 178 97 178 C87 178 80 172 75 164Z",
  },
  smile: {
    lip: `${mouthTop} C125 158 113 166 98 166 C82 166 71 157 67 144Z`,
    tongue: "M79 157 C87 151 108 150 116 156 C110 162 104 166 98 166 C90 166 84 162 79 157Z",
  },
};
const mouthMove = { duration: 0.28, ease: easeOutExpo } as const;

function Mouth({ shape }: { shape: MouthShape }) {
  if (shape === "frown") return <path d="M82 159 Q99 147 116 159" {...inked} />;
  if (shape === "o") return <ellipse cx={101} cy={155} rx={5.5} ry={6.5} fill={C.mouth} {...outlined} strokeWidth={LINE * 1.6} />;
  const open = openMouths[shape];
  return (
    <g>
      <motion.path initial={false} animate={{ d: open.lip }} transition={mouthMove} fill={C.mouth} />
      <motion.path initial={false} animate={{ d: open.tongue }} transition={mouthMove} fill={C.tongue} />
      <motion.path initial={false} animate={{ d: open.lip }} transition={mouthMove} {...inked} strokeWidth={LINE * 0.86} />
      <path d="M55 136.5 C58 142 62 145 67 144 M130 149 C135 148.5 139 146.5 141 143.5" {...inked} strokeWidth={LINE * 0.86} />
      <circle cx={55} cy={136.3} r={1.9} fill={C.ink} />
      <circle cx={141.1} cy={143.3} r={1.9} fill={C.ink} />
    </g>
  );
}

/* ── Limbs ──────────────────────────────────────────────────────────────── */

/**
 * `edge` redraws the arm with its whole outline, for where it lies over a strap: there the arm is in front of
 * something, so its root shows its edge instead of melting into the body.
 */
type ArmPass = "ink" | "fill" | "edge";

/** The one light from the upper left, in drawing units. */
const light = { cx: 82, cy: 78, r: 205 } as const;
function SkinStops() {
  return (
    <>
      <stop offset={0} stopColor={C.skinLight} />
      <stop offset={0.35} stopColor={C.skin} />
      <stop offset={0.68} stopColor={C.skinMid} />
      <stop offset={0.88} stopColor={C.skinShade} />
      <stop offset={1} stopColor={C.skinEdge} />
    </>
  );
}

/**
 * One arm's light: the body's gradient, carried back through the arm's turn and stretch. React writes the attribute
 * once; after that the motion values own it, so a change of pose can't paint the target's light on the old angle,
 * and a swing never re-renders.
 */
function ArmLight({ part, id, shoulder, angle, across, stretch }: { part: string; id: string; shoulder: Point; angle: MotionValue<number>; across: MotionValue<number>; stretch: MotionValue<number> }) {
  const ref = useRef<SVGRadialGradientElement>(null);
  const lit = useTransform(() => armLight(angle.get(), shoulder, across.get(), stretch.get()));
  const [initial] = useState(() => lit.get());
  useMotionValueEvent(lit, "change", (t) => ref.current?.setAttribute("gradientTransform", t));
  return (
    <defs>
      <radialGradient ref={ref} data-part={part} id={id} gradientUnits="userSpaceOnUse" {...light} gradientTransform={initial}>
        <SkinStops />
      </radialGradient>
    </defs>
  );
}

/** One side's fade as a ramp down the arm: black (hidden) above `from`, white (shown) below `to`. */
const ramp = (f: Fade) => ({ y1: String(f.from), y2: String(f.to) });

/**
 * One arm's mask for its top outline, in the arm's own units: each half (outer x < 0, inner x > 0) fades in along its
 * own ramp. Like ArmLight, the motion value owns the ramps after the first render, so a swing never re-renders.
 */
function ArmFade({ part, id, fades }: { part: string; id: string; fades: MotionValue<ArmFades> }) {
  const outer = useRef<SVGLinearGradientElement>(null);
  const inner = useRef<SVGLinearGradientElement>(null);
  const [initial] = useState(() => fades.get());
  useMotionValueEvent(fades, "change", (f) => {
    for (const [el, fade] of [[outer.current, f.outer], [inner.current, f.inner]] as const) {
      const { y1, y2 } = ramp(fade);
      el?.setAttribute("y1", y1);
      el?.setAttribute("y2", y2);
    }
  });
  const stops = (
    <>
      <stop offset={0} stopColor="#000" />
      <stop offset={1} stopColor="#fff" />
    </>
  );
  return (
    <defs>
      <linearGradient ref={outer} data-part={part + "-outer"} id={id + "-outer"} gradientUnits="userSpaceOnUse" x1={0} x2={0} {...ramp(initial.outer)}>
        {stops}
      </linearGradient>
      <linearGradient ref={inner} data-part={part + "-inner"} id={id + "-inner"} gradientUnits="userSpaceOnUse" x1={0} x2={0} {...ramp(initial.inner)}>
        {stops}
      </linearGradient>
      <mask id={id} maskUnits="userSpaceOnUse" x={-40} y={-40} width={80} height={130}>
        <rect x={-40} y={-40} width={40} height={130} fill={"url(#" + id + "-outer)"} />
        <rect x={0} y={-40} width={40} height={130} fill={"url(#" + id + "-inner)"} />
      </mask>
    </defs>
  );
}

type ArmLook = {
  /** Id for this arm's light. */
  skin: string;
  /** Id for the mask that fades the top outline out over the shoulder and armpit. */
  fade: string;
  /**
   * A clip for the sleeve, when the outfit has one. A sleeve is a set-in piece of cloth, so it keeps its whole
   * outline, a seam over the shoulder, instead of fading into the body.
   */
  sleeve: string | null;
};

/**
 * One arm, drawn in one of its two passes. Both passes read the same motion values, so they never part.
 * `ink`: the outline as a solid shape, placed behind the body, so outside the body it rims the arm and inside it
 * hides, which joins the arm's outer edge to the body's outline. `fill`: the arm itself, over the body and head,
 * with a top outline that fades out near the shoulder. The root has no line of its own, so the body round each
 * shoulder is mint and the arm is lit as the body is: the root melts into the side. A held prop (`children`) rides
 * in the hand with the fingers closed over it.
 */
function Arm({ side, pass, hand, reduce, angle, stretch, rest, look, headTilt, headDrop, children }: { side: "left" | "right"; pass: ArmPass; hand: Hand; reduce: boolean; angle: MotionValue<number>; stretch: MotionValue<number>; rest: number; look: ArmLook; headTilt: MotionValue<number>; headDrop: number; children?: ReactNode }) {
  const outline = { initial: false, animate: { d: hands[hand].outline }, transition: reduce ? { duration: 0 } : handMorph } as const;
  // A hand's creases only fit its own outline, so they wait out the morph rather than hang outside the hand.
  const [settled, setSettled] = useState(hand);
  useEffect(() => {
    const t = window.setTimeout(() => setSettled(hand), reduce ? 0 : handMorph.duration * 1000);
    return () => window.clearTimeout(t);
  }, [hand, reduce]);
  const shoulder = side === "left" ? joints.leftShoulder : joints.rightShoulder;
  // Volume kept: a limb stretched by s along its length thins by √s across it. The right arm is mirrored as well,
  // and the CSS scale replaces the attribute's mirror in a browser, so it carries the sign.
  const mirror = side === "right" ? -1 : 1;
  const across = useTransform(stretch, (s) => mirror / Math.sqrt(s));
  // What the hand holds moves out with the stretched hand, without being stretched itself.
  const handShift = useTransform(stretch, (s) => (s - 1) * arm.hand.y);
  const limb = { transform: side === "right" ? "scale(-1 1)" : undefined, style: { ...at({ x: 0, y: 0 }), scaleX: across, scaleY: stretch } };
  const paint = "url(#" + look.skin + ")";
  const fades = useTransform(() => armFades(hand, side, shoulder, angle.get(), stretch.get(), { tilt: headTilt.get(), drop: headDrop }));
  // The right arm lifts outward through negative angles. `rest` sets the attributes for renders that can't run Motion.
  const raisedAt = (deg: number) => raisedBy(side === "left" ? deg : -deg);
  const raised = useTransform(angle, raisedAt);
  const lowered = useTransform(raised, (r) => 1 - r);
  const restRaised = raisedAt(rest);
  return (
    <motion.g data-part={"arm-" + side} transform={rot(rest, shoulder)} style={{ ...at(shoulder), rotate: angle }}>
      {pass === "fill" && <ArmLight part={"light-" + side} id={look.skin} shoulder={shoulder} angle={angle} across={across} stretch={stretch} />}
      {pass === "fill" && !look.sleeve && <ArmFade part={"fade-" + side} id={look.fade} fades={fades} />}
      <g transform={`translate(${shoulder.x} ${shoulder.y})`}>
        {/* The right arm is the left one mirrored, so its thumb also faces the body */}
        <motion.g {...limb}>
          {pass === "ink" ? (
            <motion.path {...outline} fill={C.ink} stroke={C.ink} strokeWidth={LINE * 2} strokeLinejoin="round" />
          ) : (
            <>
              <motion.path {...outline} fill="none" stroke={C.ink} strokeWidth={LINE * 2} strokeLinejoin="round" mask={look.sleeve || pass === "edge" ? undefined : "url(#" + look.fade + ")"} />
              <motion.path {...outline} fill={paint} />
              <motion.path data-part={"low-" + side} d={arm.shine} fill="none" stroke={C.white} strokeOpacity={0.5} strokeWidth={3.4} strokeLinecap="round" opacity={1 - restRaised} style={{ opacity: lowered }} />
              <motion.path data-part={"high-" + side} d={arm.raisedShine} fill="none" stroke={C.white} strokeOpacity={0.5} strokeWidth={3.4} strokeLinecap="round" opacity={restRaised} style={{ opacity: raised }} />
              {look.sleeve && (
                <>
                  <g clipPath={look.sleeve}>
                    <motion.path {...outline} fill={C.white} />
                  </g>
                  <path d={cuff} {...inked} strokeWidth={LINE * 0.8} />
                </>
              )}
              {settled === hand && !children && <path d={hands[hand].lines} {...inked} strokeWidth={LINE * 0.8} />}
            </>
          )}
        </motion.g>
        {children && (
          <>
            <motion.g style={{ y: handShift }}>{children}</motion.g>
            <motion.g {...limb}>
              <path d={fingers.outline} fill={paint} {...outlined} />
              <path d={fingers.lines} {...inked} strokeWidth={LINE * 0.8} />
            </motion.g>
          </>
        )}
      </g>
    </motion.g>
  );
}

/** A looping offset, as a motion value that every layer can read. `null` settles it back to 0. */
function useLoop(loop: Loop) {
  const value = useMotionValue(0);
  const key = loop ? `${loop.keyframes.join()}/${loop.duration}/${loop.repeatDelay ?? 0}/${loop.times?.join() ?? ""}` : "";
  useEffect(() => {
    const controls = loop
      ? animate(value, loop.keyframes, {
          duration: loop.duration,
          repeat: Infinity,
          repeatDelay: loop.repeatDelay ?? 0,
          times: loop.times ? [...loop.times] : undefined,
          ease: loop.ease ? [...loop.ease] : "easeInOut",
        })
      : animate(value, 0, playful);
    return () => controls.stop();
    // `key` stands for `loop`: a new object each render with the same numbers is the same loop.
  }, [key, value]);
  return value;
}

/* ── Tavi ───────────────────────────────────────────────────────────────── */

export function Mascot({ mood = "idle", follow = false, className, title = "Tavi, the Tavis dolphin", decorative = false, outfit = "none", look, roaming = false, facing = "left" }: Props) {
  const reduce = usePrefersReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  const titleId = useId();
  const uid = useId().replace(/[^\w-]/g, "");
  // Gradient and mask ids are per instance: a page holds many Tavis, and some sit in hidden subtrees.
  const id = (name: string) => `${uid}-${name}`;
  // Not a template literal: the port's i18n scanner reads a template with a word in it as copy to translate.
  const paint = (name: string) => "url(#" + id(name) + ")";
  // Loops and listeners only run while Tavi is on screen and the visitor is around and hasn't paused animations.
  // A resting Tavi holds its pose and keeps blinking (not when paused), which costs a few frames every few seconds.
  const inView = useInView(ref);
  const ambientStill = useAmbientStill();
  const paused = useMotionPaused();
  const still = ambientStill || !inView;
  const blink = useBlink(!reduce && !paused && inView && mood !== "cheer");
  const mirrored = facing === "right";
  const gaze = useGaze(follow && !still, ref, look ?? (mood === "think" ? THINK_GAZE : null), mirrored ? -1 : 1, reduce);
  useEffect(() => (roaming || !inView ? undefined : enterStage()), [roaming, inView]);

  const hasProp = outfitHasProp(outfit);
  const pose = { ...poses[mood], ...(hasProp ? holdingPoses[mood] : undefined) };
  const holding = hasProp && Math.abs(pose.arms[1]) < 30;
  const leftTarget = pose.arms[0];
  const rightTarget = holding ? HOLD : pose.arms[1];
  const finTarget = -pose.tilt * 0.8 + (mood === "sad" ? -8 : 0);
  const live = !still && !reduce;
  const cheering = live && mood === "cheer";
  const hopping = { ...hop, repeat: Infinity, ease: "easeOut" } as const;
  const swimming = live && mood === "swim";
  const swimBody = { duration: stroke.duration, repeat: Infinity, times: [...stroke.lag], ease: [...stroke.ease] };

  // Poses ride springs; loops ride on top. Every layer of a part reads the same values.
  const leftPose = useSprung(leftTarget, armSpring, reduce);
  const rightPose = useSprung(rightTarget, armSpring, reduce);
  const swing = swings(mood, holding);
  const leftSwing = useLoop(live ? swing.left : null);
  const rightSwing = useLoop(live ? swing.right : null);
  const leftArm = useTransform(() => leftPose.get() + leftSwing.get());
  const rightArm = useTransform(() => rightPose.get() + rightSwing.get());
  const leftFlesh = useFlesh(leftArm, reduce);
  const rightFlesh = useFlesh(rightArm, reduce);
  // How much of each strap lies over its arm's root: all of it on a hanging arm, none on a raised one.
  const nearStrapOver = useTransform(leftArm, (deg) => 1 - raisedBy(deg));
  const farStrapOver = useTransform(rightArm, (deg) => 1 - raisedBy(-deg));
  // A prop counter-turns against the arm, so it stays upright in the hand at any angle (the diploma turns with it).
  const propTurn = useTransform(() => -rightArm.get());
  const tilt = useSprung(pose.tilt, headSpring, reduce);
  // The head sinks a little when sad.
  const headDrop = mood === "sad" ? 3 : 0;
  const finTurn = useSprung(finTarget, finSpring, reduce);
  const breath = useLoop(live && mood !== "cheer" && mood !== "swim" ? { keyframes: [0, 1, 0], duration: breathing.duration } : null);
  const chestRise = useTransform(breath, (b) => breathing.rise * b);
  const swell = useTransform(breath, (b) => 1 + breathing.swell * b);

  const skin = paint("skin");
  const armLook = (side: "left" | "right"): ArmLook => ({ skin: id("skin-" + side), fade: id("fade-" + side), sleeve: outfitHasSleeves(outfit) ? paint("sleeve") : null });
  const held = (
    <g transform={`translate(${grip.x} ${grip.y + 2})`}>
      <Prop outfit={outfit} still={still} />
    </g>
  );
  const arms = (pass: ArmPass) => (
    <>
      <Arm side="left" pass={pass} hand={pose.hands[0]} reduce={reduce} angle={leftArm} stretch={leftFlesh} rest={leftTarget} look={armLook("left")} headTilt={tilt} headDrop={headDrop} />
      <Arm side="right" pass={pass} hand={hasProp ? "fist" : pose.hands[1]} reduce={reduce} angle={rightArm} stretch={rightFlesh} rest={rightTarget} look={armLook("right")} headTilt={tilt} headDrop={headDrop}>
        {pass === "fill" &&
          hasProp &&
          (propTurnsWithHand(outfit) ? (
            held
          ) : (
            <motion.g data-part="prop" transform={rot(-rightTarget, grip)} style={{ ...at(grip), rotate: propTurn }}>
              {held}
            </motion.g>
          ))}
      </Arm>
    </>
  );

  return (
    <svg
      ref={ref}
      viewBox={VIEWBOX}
      overflow="visible"
      data-tavi={mood}
      data-follow={follow || undefined}
      data-holding={holding || undefined}
      data-facing={facing}
      className={cx("select-none", className)}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-labelledby": titleId })}
    >
      {!decorative && <title id={titleId}>{title}</title>}
      <defs>
        {/* One light from the upper left for every mint part, in drawing units, so parts that move over each other match */}
        <radialGradient id={id("skin")} gradientUnits="userSpaceOnUse" {...light}>
          <SkinStops />
        </radialGradient>
        <clipPath id={id("headShape")} clipPathUnits="userSpaceOnUse">
          <path d={headShape} />
        </clipPath>
        {/* The head and body together, the head turned as it is: what goes over the shoulders turns away at the outline */}
        <clipPath id={id("figure")} clipPathUnits="userSpaceOnUse">
          <motion.path d={headShape} transform={rot(pose.tilt, joints.neck)} style={{ ...at(joints.neck), rotate: tilt }} animate={{ y: headDrop }} transition={playful} />
          <path d={body} />
        </clipPath>
        {/* Round each shoulder, out to the arm's root but short of a hand swung across the chest: where a strap lies over the arm */}
        <clipPath id={id("shoulder-left")} clipPathUnits="userSpaceOnUse">
          <circle cx={joints.leftShoulder.x} cy={joints.leftShoulder.y} r={SHOULDER} />
        </clipPath>
        <clipPath id={id("shoulder-right")} clipPathUnits="userSpaceOnUse">
          <circle cx={joints.rightShoulder.x} cy={joints.rightShoulder.y} r={SHOULDER} />
        </clipPath>
        <mask id={id("strapBand")} maskUnits="userSpaceOnUse" x={-60} y={-60} width={400} height={420}>
          <StrapBand outfit={outfit} />
        </mask>
        {/* In each arm's own coordinates, like the fade: the arm above the cuff */}
        <clipPath id={id("sleeve")} clipPathUnits="userSpaceOnUse">
          <path d={`M-40 -40 H40 V${SLEEVE} H-40Z`} />
        </clipPath>
      </defs>

      <g transform={mirrored ? MIRROR : undefined}>
        {mood !== "swim" && (
          <motion.ellipse
            data-part="shadow"
            cx={116}
            cy={288}
            rx={86}
            ry={8}
            fill={C.shadow}
            fillOpacity={0.13}
            style={at(joints.feet)}
            animate={cheering ? { scaleX: [1, 0.78, 1] } : { scaleX: 1 }}
            transition={cheering ? hopping : playful}
          />
        )}

        {/* Every loop needs a resting target: an empty `animate` would leave a repeating animation running. */}
        <motion.g
          data-part="figure"
          animate={cheering ? { y: [0, -16, 0] } : swimming ? { y: [0, -5, 0] } : { y: 0 }}
          transition={cheering ? hopping : swimming ? swimBody : playful}
        >
          <OutfitBack outfit={outfit} />

          <motion.g
            data-part="tail"
            style={at(joints.tail)}
            animate={!live ? { rotate: 0 } : swimming ? { rotate: [-4, 8, -4] } : cheering ? { rotate: [0, 9, 0] } : { rotate: [0, 6, 0] }}
            transition={!live ? playful : swimming ? swimBody : cheering ? hopping : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <path d={tail} fill={skin} {...outlined} />
            <path d="M170 251 C188 251 202 248 212 244 C204 249 188 254 172 254.5Z" fill={C.white} />
            <path d="M214 200 C219 195 224 192 229 191" fill="none" stroke={C.white} strokeOpacity={0.6} strokeWidth={3} strokeLinecap="round" />
          </motion.g>

          <motion.g data-part="chest" style={{ y: chestRise }}>{arms("ink")}</motion.g>

          <motion.g data-part="torso" style={{ ...at(joints.feet), scaleY: swell }}>
            <path d={body} fill={skin} {...outlined} />
            <path d={belly} fill={C.white} />
            <path d={soles} fill={C.whiteShade} />
            <path d="M81 253 C94 250 111 250 126 254" {...inked} />
            {/* The real logo as paths, so it reads the same in every renderer, fonts or not */}
            <g transform={`${mirrored ? LOGO_UNMIRROR : ""} translate(55 204) scale(${23 / logo.height})`}>
              <path d={logo.chip} fill={C.brand} />
              <path d={logo.word} fill={C.word} />
            </g>
            <OutfitBody outfit={outfit} />
          </motion.g>

          <motion.g data-part="chest" style={{ y: chestRise }}>
            <motion.g transform={rot(pose.tilt, joints.neck)} style={{ ...at(joints.neck), rotate: tilt }} animate={{ y: headDrop }} transition={playful}>
              <motion.g transform={rot(finTarget, joints.fin)} style={{ ...at(joints.fin), rotate: finTurn }}>
                <motion.g data-part="fin" style={at(joints.fin)} animate={cheering ? { rotate: [0, -7, 3, 0] } : { rotate: 0 }} transition={cheering ? hopping : playful}>
                  <path d={fin} fill={C.fin} {...outlined} />
                  <path d="M148 31 C156 25 164 21 171 21" fill="none" stroke={C.white} strokeOpacity={0.6} strokeWidth={4} strokeLinecap="round" />
                </motion.g>
              </motion.g>
              <path d={headShape} fill={skin} />
              {/* Clipped to the head, so the chin ends on the jaw's curve, not on the white's own flat foot */}
              <path d={faceWhite} fill={C.white} clipPath={paint("headShape")} />
              <path d="M20 128 C18 100 34 72 62 56" fill="none" stroke={C.rim} strokeWidth={5} strokeLinecap="round" opacity={0.85} />
              <path d={headEdge} {...inked} />
              <ellipse cx={80} cy={62} rx={20} ry={7} fill={C.white} fillOpacity={0.6} transform="rotate(-14 80 62)" />
              <ellipse cx={54} cy={76} rx={3.5} ry={2.2} fill={C.white} fillOpacity={0.6} transform="rotate(-34 54 76)" />

              {/* Beak: a soft bump above the mouth with a crease along its top */}
              <path d="M74 131 C77 117 116 115 120 134 C108 126 86 125 74 131Z" fill={C.skinMid} />
              <path d="M76 130 Q97 118 118 133" fill="none" stroke={C.crease} strokeWidth={2.4} strokeLinecap="round" />

              <Eye {...eyes.left} side="left" state={pose.eyes[0]} closed={blink} gaze={gaze} />
              <Eye {...eyes.right} side="right" state={pose.eyes[1]} closed={blink} gaze={gaze} />

              <ellipse cx={34} cy={134} rx={10} ry={6.5} fill={C.cheek} opacity={0.9} />
              <ellipse cx={166} cy={141} rx={10.5} ry={7} fill={C.cheek} opacity={0.9} />

              <Mouth shape={pose.mouth} />
              <OutfitHead outfit={outfit} />
            </motion.g>

            <OutfitStraps outfit={outfit} figure={paint("figure")} />
            {arms("fill")}
            {outfitHasStraps(outfit) && <g mask={paint("strapBand")}>{arms("edge")}</g>}
            <OutfitStraps
              outfit={outfit}
              figure={paint("figure")}
              over={[
                { clip: paint("shoulder-left"), rest: 1 - raisedBy(leftTarget), live: nearStrapOver },
                { clip: paint("shoulder-right"), rest: 1 - raisedBy(-rightTarget), live: farStrapOver },
              ]}
            />
          </motion.g>

          {pose.burst && (
            <motion.g data-part="burst" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={playful} stroke={C.sun} strokeWidth={5.5} strokeLinecap="round">
              {mood === "cheer" ? (
                <>
                  <path d="M-23 118 L-11 118" />
                  <path d="M-19 94 L-8 102" />
                  <path d="M-5 74 L1 87" />
                  <path d="M239 118 L227 118" />
                  <path d="M235 94 L224 102" />
                  <path d="M221 74 L215 87" />
                </>
              ) : (
                <>
                  <path d="M-22 112 L-9 115" />
                  <path d="M-16 88 L-5 99" />
                  <path d="M2 72 L6 87" />
                </>
              )}
            </motion.g>
          )}
        </motion.g>
      </g>
    </svg>
  );
}
