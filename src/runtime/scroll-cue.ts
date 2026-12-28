import { covers } from "./covers";
import { reducedMotion } from "./dom";

/** Past this far down, the visitor has found the scroll and the cue goes. */
const SCROLLED = 40;
/** A page shorter than this beyond the screen has nothing much below the fold to point at. */
const BELOW = 200;
/** Held back until the hero's intro has played, so it arrives as its own beat instead of with the headline. */
const ARRIVE = 1200;

/** Shows and hides the cue (v2/scroll-cue.tsx). Once the visitor has scrolled it is gone for good, and so is this work. */
export function scrollCue() {
  const cue = document.getElementById("scroll-cue");
  if (!(cue instanceof HTMLButtonElement)) return;
  const arrow = cue.querySelector("svg");
  // The bounce runs only while the cue shows.
  arrow?.classList.remove("animate-bounce");
  let frame = 0;

  const show = (shown: boolean) => {
    cue.setAttribute("aria-hidden", String(!shown));
    cue.tabIndex = shown ? 0 : -1;
    cue.classList.toggle("opacity-100", shown);
    for (const name of ["pointer-events-none", "translate-y-3", "opacity-0"]) cue.classList.toggle(name, !shown);
    arrow?.classList.toggle("animate-bounce", shown && !reducedMotion.matches);
  };
  const check = () => {
    frame = 0;
    const scrolled = window.scrollY >= SCROLLED;
    show(!scrolled && document.documentElement.scrollHeight - window.innerHeight > BELOW && !covers(cue, "#scroll-cue"));
    if (scrolled) stop();
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(check);
  };
  const resized = new ResizeObserver(schedule);
  const stop = () => {
    resized.disconnect();
    removeEventListener("scroll", schedule);
    removeEventListener("resize", schedule);
  };
  // Checked as it arrives and whenever the page's height changes: images and fonts move what sits under its spot.
  setTimeout(() => {
    resized.observe(document.body);
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    schedule();
  }, ARRIVE);

  cue.addEventListener("click", () => {
    const hero = document.getElementById("top");
    const bar = document.querySelector("header")?.offsetHeight ?? 0;
    const top = hero ? hero.getBoundingClientRect().bottom + window.scrollY - bar : window.innerHeight * 0.8;
    window.scrollTo({ top, behavior: reducedMotion.matches ? "auto" : "smooth" });
  });
}
