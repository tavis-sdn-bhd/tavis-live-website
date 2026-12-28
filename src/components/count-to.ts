const format = (n: number) => Math.round(n).toLocaleString("en-MY");
/** A count as it is shown: grouped digits, then its suffix ("20,000+"). */
export const countText = (value: number, suffix: string) => format(value) + suffix;

const DURATION_MS = 1200;
/** The site's expo ease-out in closed form, close enough to its bezier for digits. */
const easeOut = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));

/**
 * Resets a counter that is off screen to 0 and counts it up the first time it is mostly in view. One already on screen,
 * and every one with reduced motion or paused animations, keeps the number it was drawn with. Returns how to stop.
 */
export function countWhenSeen(el: HTMLElement, value: number, suffix: string): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "paused") return () => {};
  let frame = 0;
  let placed = false;
  const seen = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      // The first report says where the counter is: on screen already, and it keeps its number.
      if (!placed) {
        placed = true;
        if (entry.isIntersecting) seen.disconnect();
        else el.textContent = countText(0, suffix);
        return;
      }
      if (entry.intersectionRatio < 0.6) return;
      seen.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.max(0, now - start) / DURATION_MS;
        el.textContent = countText(value * easeOut(t), suffix);
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    },
    { threshold: [0, 0.6] },
  );
  seen.observe(el);
  return () => {
    seen.disconnect();
    cancelAnimationFrame(frame);
    el.textContent = countText(value, suffix);
  };
}
