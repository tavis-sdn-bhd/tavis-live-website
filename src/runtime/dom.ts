/** Every match on the page that is not inside an island: React draws and moves what is. */
export function outside<T extends HTMLElement | SVGElement = HTMLElement>(selector: string): T[] {
  return [...document.querySelectorAll<T>(selector)].filter((el) => !el.closest("[data-island]"));
}

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

/** The curves of motion.tsx, for the browser's own animations. */
export const easeOutExpo = "cubic-bezier(0.16, 1, 0.3, 1)";
export const easeOutQuart = "cubic-bezier(0.25, 1, 0.5, 1)";
