import { armFades, armLight, breathing, hop, joints, poses, raisedBy, stroke, swings, type Hand, type Loop, type Mood } from "@/components/mascot-rig";
import { isMotionPaused, subscribeMotionPaused } from "@/components/motion-state";
import { isVisitorIdle, subscribeVisitorIdle } from "@/components/visitor-idle";
import { outside, reducedMotion } from "./dom";

/* Moves the Tavis a page was sent with, from the same rig and loops mascot.tsx plays, with no React and no Motion. One
   frame loop moves every Tavi on screen and stops when none is, when the visitor goes idle and while animations are
   paused. Each has already been drawn in its pose, so this only ever adds a swing to it. */

const THINK_GAZE = { x: -3, y: -3 };
/** How long loops take to swell in and settle out, so a Tavi never starts or stops with a jump. */
const EASE_IN_MS = 500;

/* ── Loops ── */

type Curve = (t: number) => number;

/** A CSS cubic-bezier, solved by bisection: 18 halvings land within a hundred-thousandth, finer than any pixel here. */
function bezier(x1: number, y1: number, x2: number, y2: number): Curve {
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x) => {
    if (x <= 0 || x >= 1) return Math.min(1, Math.max(0, x));
    let low = 0;
    let high = 1;
    for (let i = 0; i < 18; i++) {
      const mid = (low + high) / 2;
      if (at(x1, x2, mid) < x) low = mid;
      else high = mid;
    }
    return at(y1, y2, (low + high) / 2);
  };
}
const easeInOut = bezier(0.42, 0, 0.58, 1);
const easeOut = bezier(0, 0, 0.58, 1);
const pull = bezier(...stroke.ease[0]);

type Track = { keyframes: readonly number[]; duration: number; repeatDelay?: number; times?: readonly number[]; curves: readonly Curve[] };

/** A looping offset's value `ms` into its life. */
function sample({ keyframes, duration, repeatDelay = 0, times, curves }: Track, ms: number): number {
  const steps = keyframes.length - 1;
  const p = Math.min(1, ((ms / 1000) % (duration + repeatDelay)) / duration);
  const when = (i: number) => times?.[i] ?? i / steps;
  let i = 0;
  while (i < steps - 1 && p > when(i + 1)) i++;
  const t = (p - when(i)) / (when(i + 1) - when(i));
  const from = keyframes[i] ?? 0;
  return from + ((keyframes[i + 1] ?? 0) - from) * (curves[i % curves.length] ?? easeInOut)(t);
}

const strokeCurves = [pull, easeInOut];
const swingTrack = (loop: Loop): Track | null => loop && { ...loop, curves: loop.ease ? strokeCurves : [easeInOut] };
const hopTrack = (keyframes: number[]): Track => ({ keyframes, ...hop, curves: [easeOut] });
const lagTrack = (keyframes: number[]): Track => ({ keyframes, duration: stroke.duration, times: stroke.lag, curves: strokeCurves });

/** What each mood moves besides the arms (mascot.tsx gives the same numbers to Motion). */
function bodyTracks(mood: Mood) {
  if (mood === "cheer") return { rise: hopTrack([0, -16, 0]), tail: hopTrack([0, 9, 0]), shadow: hopTrack([0, -0.22, 0]), fin: hopTrack([0, -7, 3, 0]), breath: null };
  if (mood === "swim") return { rise: lagTrack([0, -5, 0]), tail: lagTrack([-4, 8, -4]), shadow: null, fin: null, breath: null };
  return {
    rise: null,
    tail: { keyframes: [0, 6, 0], duration: 2.4, curves: [easeInOut] },
    shadow: null,
    fin: null,
    breath: { keyframes: [0, 1, 0], duration: breathing.duration, curves: [easeInOut] },
  };
}

const bubbleRise: Track = { keyframes: [0, 1], duration: 1.8, curves: [easeOut] };

/* ── One Tavi ── */

const attribute = (el: Element, name: string, value: string) => el.setAttribute(name, value);

/** The degrees an arm was drawn at: its `transform` attribute, "rotate(136 34 177)". */
const drawnAt = (arm: Element | undefined) => Number(/rotate\((-?[\d.]+)/.exec(arm?.getAttribute("transform") ?? "")?.[1] ?? 0);

/** Moves one side's arm to an angle: the limb, its light, its outline's fade, its shine and the strap over it. */
function armMover(svg: SVGSVGElement, side: "left" | "right", hand: Hand, tilt: number) {
  const parts = (name: string) => [...svg.querySelectorAll<SVGElement>(`[data-part="${name}"]`)];
  const limbs = parts(`arm-${side}`);
  const lights = parts(`light-${side}`);
  const outer = parts(`fade-${side}-outer`);
  const inner = parts(`fade-${side}-inner`);
  const low = parts(`low-${side}`);
  const high = parts(`high-${side}`);
  const straps = parts(`strap-${side}`);
  const props = side === "right" ? parts("prop") : [];
  const shoulder = side === "left" ? joints.leftShoulder : joints.rightShoulder;
  const rest = drawnAt(limbs[0]);
  const drop = svg.dataset.tavi === "sad" ? 3 : 0;
  // The fade walks the arm's outline against the body's, the dearest sum here. It hardly changes within half a degree,
  // so each half degree is worked out once.
  const fades = new Map<number, ReturnType<typeof armFades>>();
  let shown = Number.NaN;

  return (swing: number) => {
    // A twentieth of a degree is a thirtieth of a unit at the hand: less than a pixel shows.
    const deg = Math.round((rest + swing) * 20) / 20;
    if (deg === shown) return;
    shown = deg;
    for (const el of limbs) el.style.transform = `rotate(${deg}deg)`;
    for (const el of props) el.style.transform = `rotate(${-deg}deg)`;
    const light = armLight(deg, shoulder, side === "right" ? -1 : 1, 1);
    for (const el of lights) attribute(el, "gradientTransform", light);
    if (outer.length > 0) {
      const step = Math.round(deg * 2) / 2;
      let fade = fades.get(step);
      if (!fade) fades.set(step, (fade = armFades(hand, side, shoulder, step, 1, { tilt, drop })));
      for (const [els, f] of [[outer, fade.outer], [inner, fade.inner]] as const) {
        for (const el of els) {
          attribute(el, "y1", String(f.from));
          attribute(el, "y2", String(f.to));
        }
      }
    }
    const raised = raisedBy(side === "left" ? deg : -deg);
    for (const el of high) el.style.opacity = String(raised);
    for (const el of [...low, ...straps]) el.style.opacity = String(1 - raised);
  };
}

type Tavi = { svg: SVGSVGElement; seen: boolean; frame(now: number, live: boolean): boolean };

function tavi(svg: SVGSVGElement): Tavi {
  const mood = svg.dataset.tavi as Mood;
  const holding = "holding" in svg.dataset;
  const pose = poses[mood];
  const parts = (name: string) => [...svg.querySelectorAll<SVGElement>(`[data-part="${name}"]`)];
  const [figure, tail, chests, torso, shadow, fin, gazes, lids, bubbles] = ["figure", "tail", "chest", "torso", "shadow", "fin", "gaze", "lids", "bubble"].map(parts) as SVGElement[][] as [
    SVGElement[], SVGElement[], SVGElement[], SVGElement[], SVGElement[], SVGElement[], SVGElement[], SVGElement[], SVGElement[],
  ];
  const swing = swings(mood, holding);
  const arms = [
    { move: armMover(svg, "left", pose.hands[0], pose.tilt), track: swingTrack(swing.left) },
    { move: armMover(svg, "right", pose.hands[1], pose.tilt), track: swingTrack(swing.right) },
  ].filter((arm) => arm.track !== null);
  const body = bodyTracks(mood);
  const mirror = svg.dataset.facing === "right" ? -1 : 1;
  const follow = "follow" in svg.dataset;

  /** 0 at rest, 1 in full swing. */
  let gain = 0;
  let clock = 0;
  let last = 0;
  let blinkAt = 0;
  let lidsShut = false;
  const gaze = { x: 0, y: 0, tx: 0, ty: 0 };
  if (mood === "think") Object.assign(gaze, { tx: THINK_GAZE.x * mirror, ty: THINK_GAZE.y });

  const turn = (els: SVGElement[], transform: string) => {
    for (const el of els) el.style.transform = transform;
  };

  if (follow) {
    let box: DOMRect | null = null;
    const forget = () => (box = null);
    addEventListener("scroll", forget, { passive: true });
    addEventListener("resize", forget);
    addEventListener(
      "pointermove",
      (event) => {
        if (!self.seen || !canMove()) return;
        box ??= svg.getBoundingClientRect();
        const dx = event.clientX - (box.left + box.width * 0.4);
        const dy = event.clientY - (box.top + box.height * 0.43);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 260);
        gaze.tx = (dx / d) * 3.4 * k * mirror;
        gaze.ty = (dy / d) * 2.8 * k;
      },
      { passive: true },
    );
  }

  const self: Tavi = {
    svg,
    seen: false,
    frame(now, live) {
      const dt = Math.min(64, now - last);
      last = now;
      clock += dt;
      gain = Math.min(1, Math.max(0, gain + (live ? dt : -dt) / EASE_IN_MS));
      const g = gain * gain * (3 - 2 * gain);
      const at = (track: Track | null) => (track ? sample(track, clock) * g : 0);

      for (const arm of arms) arm.move(at(arm.track));
      if (body.rise) turn(figure, `translateY(${at(body.rise)}px)`);
      if (body.shadow) turn(shadow, `scaleX(${1 + at(body.shadow)})`);
      if (body.fin) turn(fin, `rotate(${at(body.fin)}deg)`);
      turn(tail, `rotate(${at(body.tail)}deg)`);
      if (body.breath) {
        const breath = at(body.breath);
        turn(chests, `translateY(${breathing.rise * breath}px)`);
        turn(torso, `scaleY(${1 + breathing.swell * breath})`);
      }
      bubbles.forEach((el, i) => {
        const t = clock - i * 600;
        const rise = t > 0 ? sample(bubbleRise, t) : 0;
        attribute(el, "cy", String(-30 - 24 * rise));
        el.style.opacity = String(g * (1 - Math.abs(2 * rise - 1)));
      });

      // The eyes chase the pointer without overshoot, at the same pace whatever the screen's refresh rate.
      const ease = 1 - Math.exp(-dt / 70);
      if (Math.abs(gaze.tx - gaze.x) + Math.abs(gaze.ty - gaze.y) > 0.01) {
        gaze.x += (gaze.tx - gaze.x) * ease;
        gaze.y += (gaze.ty - gaze.y) * ease;
        turn(gazes, `translate(${gaze.x}px, ${gaze.y}px)`);
      }

      if (lids.length > 0) {
        blinkAt ||= now + 2600 + Math.random() * 2600;
        const shut = now > blinkAt;
        if (shut !== lidsShut) {
          lidsShut = shut;
          turn(lids, shut ? "scaleY(0.08)" : "none");
        }
        if (now > blinkAt + 130) blinkAt = now + 2600 + Math.random() * 2600;
      }
      return gain > 0;
    },
  };

  // The yellow strokes by his hands spring out once he is there to be seen.
  for (const burst of parts("burst")) {
    burst.style.opacity = "1";
    burst.style.transform = "none";
    if (!reducedMotion.matches) burst.animate({ opacity: [0, 1], transform: ["scale(0.6)", "scale(1)"] }, { duration: 450, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" });
  }
  return self;
}

const canMove = () => !reducedMotion.matches && !isMotionPaused() && !isVisitorIdle();

export function animateTavis() {
  const all = new Map<Element, Tavi>(outside<SVGSVGElement>("svg[data-tavi]").map((svg) => [svg, tavi(svg)]));
  let frame = 0;
  const step = (now: number) => {
    const live = canMove();
    let moving = false;
    for (const each of all.values()) if (each.seen && each.frame(now, live)) moving = true;
    frame = moving ? requestAnimationFrame(step) : 0;
  };
  const run = () => {
    if (canMove() && [...all.values()].some((each) => each.seen)) frame ||= requestAnimationFrame(step);
  };
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const each = all.get(target);
      if (each) each.seen = isIntersecting;
    }
    run();
  });
  for (const svg of all.keys()) seen.observe(svg);
  subscribeMotionPaused(run);
  subscribeVisitorIdle(run);
  reducedMotion.addEventListener("change", run);
}
