import { placeOf } from "@/components/v2/story-place";
import { reducedMotion } from "./dom";

/** Walks the about page's journey (v2/story.tsx): the pinned deck with the page's scroll, the reel with a swipe. */
export function journey() {
  const section = document.getElementById("journey");
  const deck = section?.querySelector<HTMLElement>("[data-journey=deck]");
  const reel = section?.querySelector<HTMLElement>("[data-journey=reel]");
  if (section && deck) walkDeck(section, deck);
  if (reel) walkReel(reel);
}

/** Moves a path's fuse and badges, and returns the badges. */
function pathIn(form: HTMLElement) {
  const path = form.querySelector<HTMLElement>("[data-path]");
  const fuses = [...(path?.querySelectorAll<HTMLElement>("[data-fuse]") ?? [])];
  const badges = [...(path?.querySelectorAll("button") ?? [])];
  let current = 0;
  return {
    badges,
    /** `fill` runs from 0 to 1 along the path. Says whether the year on show changed. */
    move(fill: number, year: number) {
      for (const fuse of fuses) fuse.style.setProperty("--fill", fill.toFixed(4));
      if (year === current) return false;
      current = year;
      path?.toggleAttribute("data-arrived", year === badges.length - 1);
      badges.forEach((badge, i) => {
        badge.toggleAttribute("data-ahead", i > year);
        if (i === year) badge.setAttribute("aria-current", "step");
        else badge.removeAttribute("aria-current");
      });
      return true;
    },
  };
}

/** Runs `update` at most once a frame while `target` scrolls and `el` is near the screen. */
function onScrollNear(el: HTMLElement, target: HTMLElement | Window, update: () => void) {
  let frame = 0;
  const run = () => {
    frame = 0;
    update();
  };
  const schedule = () => {
    frame ||= requestAnimationFrame(run);
  };
  new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      target.addEventListener("scroll", schedule, { passive: true });
      addEventListener("resize", schedule);
    } else {
      target.removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
    }
    // Once more either way, so a jump past the end leaves it finished.
    schedule();
  }).observe(el);
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/* The page's scroll through the section is cut in one part per year: the fuse leaves a badge as its part begins and
   reaches the next one as that part ends, which is when the year changes; through the last part it rests on the last
   badge. */
function walkDeck(section: HTMLElement, deck: HTMLElement) {
  const path = pathIn(deck);
  const cards = [...deck.querySelectorAll<HTMLElement>("[data-card]")];
  const digits = [...deck.querySelectorAll<HTMLElement>("[data-digit]")];
  const count = cards.length;
  const last = Math.max(1, count - 1);
  onScrollNear(section, window, () => {
    // Not the form on show at this size.
    if (!deck.offsetParent && getComputedStyle(deck).display === "none") return;
    const p = clamp(-section.getBoundingClientRect().top / Math.max(1, section.offsetHeight - window.innerHeight));
    const year = Math.min(count - 1, Math.floor(p * count));
    if (!path.move(Math.min(1, (p * count) / last), year)) return;
    cards.forEach((card, i) => (card.dataset.place = placeOf(i - year)));
    const text = cards[year]?.dataset.card ?? "";
    digits.forEach((digit, i) => digit.style.setProperty("--digit", text[i] ?? "0"));
  });
  // A badge scrolls the page to the start of its year, where the fuse has just reached it.
  path.badges.forEach((badge, i) =>
    badge.addEventListener("click", () => {
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + ((i + 0.08) / count) * (section.offsetHeight - window.innerHeight), behavior: "smooth" });
    }),
  );
}

function walkReel(reel: HTMLElement) {
  const row = reel.querySelector<HTMLElement>("[data-reel]");
  if (!row) return;
  const path = pathIn(reel);
  const last = Math.max(1, path.badges.length - 1);
  onScrollNear(reel, row, () => {
    const length = row.scrollWidth - row.clientWidth;
    if (length <= 0) return;
    const p = clamp(row.scrollLeft / length);
    path.move(p, Math.round(p * last));
  });
  path.badges.forEach((badge, i) =>
    badge.addEventListener("click", () => {
      row.scrollTo({ left: (i / last) * (row.scrollWidth - row.clientWidth), behavior: reducedMotion.matches ? "instant" : "smooth" });
    }),
  );
}
