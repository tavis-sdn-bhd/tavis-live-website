import { covers } from "./covers";

/** Blocks the button steps aside for: the contact block, and any call to action marked `data-cta` (pricing, the page's
    closing, the download block), so it never sits on the buttons that already do its job. */
const aside = "#contact, [data-cta]";
/** How often the button's place is looked at while the page scrolls. Each look asks the browser to lay the page out, so
    it is kept off most frames. */
const LOOK_EVERY = 120;

/** Shows the WhatsApp button (components/floating-chat.tsx) once the hero is gone, wherever it hides nothing. */
export function floatingChat() {
  const chat = document.getElementById("floating-chat");
  const spot = chat?.querySelector("[data-spot]");
  if (!chat || !spot) return;
  let pastHero = false;
  let timer = 0;
  const blocking = new Set<Element>();

  const look = () => {
    timer = 0;
    chat.toggleAttribute("data-shown", pastHero && blocking.size === 0 && !covers(spot, "#floating-chat"));
  };
  const schedule = () => {
    if (!pastHero || blocking.size > 0) return;
    timer ||= window.setTimeout(look, LOOK_EVERY);
  };

  const hero = document.getElementById("top");
  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (target === hero) pastHero = !isIntersecting;
      else if (isIntersecting) blocking.add(target);
      else blocking.delete(target);
    }
    if (!pastHero || blocking.size > 0) chat.removeAttribute("data-shown");
    else schedule();
  });
  if (hero) seen.observe(hero);
  for (const block of document.querySelectorAll(aside)) seen.observe(block);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
}
