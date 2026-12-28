import { easeOutExpo, easeOutQuart, outside, reducedMotion } from "./dom";

/** The header (v2/header.tsx): its hairline once the hero has gone behind it, and the menu its button opens. */
export function header() {
  const bar = outside("header")[0];
  if (!bar) return;
  let pastHero = false;
  let close: (() => void) | null = null;
  const rule = () => {
    bar.classList.toggle("border-line", pastHero || close !== null);
    bar.classList.toggle("border-transparent", !pastHero && close === null);
  };

  // Past the hero at once on a page without one.
  const hero = document.getElementById("top");
  if (hero) {
    new IntersectionObserver(
      ([entry]) => {
        pastHero = !!entry && !entry.isIntersecting;
        rule();
      },
      { rootMargin: `-${bar.offsetHeight}px 0px 0px 0px` },
    ).observe(hero);
  } else {
    pastHero = true;
    rule();
  }

  const button = bar.querySelector<HTMLButtonElement>("button[aria-expanded]");
  const template = document.getElementById("menu-sheet");
  if (!button || !(template instanceof HTMLTemplateElement)) return;
  button.setAttribute("aria-controls", "menu");
  button.addEventListener("click", () => {
    if (close) close();
    else open(button, template);
  });

  function open(button: HTMLButtonElement, template: HTMLTemplateElement) {
    // A sheet still on its way out makes room for this one.
    document.getElementById("menu")?.remove();
    const sheet = document.importNode(template.content, true).firstElementChild;
    if (!(sheet instanceof HTMLElement)) return;
    const moving = !reducedMotion.matches;
    const enter = (el: HTMLElement, y: number, options: KeyframeAnimationOptions) => {
      el.style.opacity = "";
      el.style.transform = "";
      el.animate({ opacity: [0, 1], transform: [moving ? `translateY(${y}px)` : "none", "none"] }, { easing: easeOutExpo, fill: "backwards", ...options });
    };
    bar?.insertAdjacentElement("afterend", sheet);
    enter(sheet, -8, { duration: 350 });
    sheet.querySelectorAll("li").forEach((row, i) => enter(row, 8, { duration: 400, delay: 30 * i + 40 }));

    const root = document.documentElement;
    const { overflow } = root.style;
    root.style.overflow = "hidden";
    // The page behind leaves the tab order while the menu is open.
    const behind = ["main", "contact", "floating-chat"].flatMap((id) => document.getElementById(id) ?? []);
    for (const el of behind) el.inert = true;
    button.setAttribute("aria-expanded", "true");
    sheet.querySelector<HTMLElement>("a")?.focus({ preventScroll: true });

    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close?.();
      button.focus();
    };
    const wide = matchMedia("(min-width: 80rem)");
    const onWide = () => wide.matches && close?.();
    // A picked link leaves the page, or moves within it: either way the menu is done.
    sheet.addEventListener("click", (event) => event.target instanceof Element && event.target.closest("nav a") && close?.());
    addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);

    close = () => {
      close = null;
      root.style.overflow = overflow;
      for (const el of behind) el.inert = false;
      removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      button.setAttribute("aria-expanded", "false");
      rule();
      const leaving = sheet.animate({ opacity: 0, transform: moving ? "translateY(-8px)" : "none" }, { duration: 210, easing: easeOutQuart, fill: "forwards" });
      sheet.inert = true;
      leaving.onfinish = () => sheet.remove();
    };
    rule();
  }
}
