const easeOutQuart = "cubic-bezier(0.25, 1, 0.5, 1)";
const opening: KeyframeAnimationOptions = { duration: 280, easing: easeOutQuart };
const closing: KeyframeAnimationOptions = { duration: 170, easing: easeOutQuart };

const running = new WeakMap<HTMLDetailsElement, Animation>();

/** Eases a <details> open or shut for a click on its own summary, in place of the browser's jump (eased-details.tsx). */
export function easeDetails(details: HTMLDetailsElement, event: { defaultPrevented: boolean; target: EventTarget | null; preventDefault(): void }) {
  const summary = details.querySelector(":scope > summary");
  if (event.defaultPrevented || !(summary instanceof HTMLElement)) return;
  if (!(event.target instanceof Element) || event.target.closest("summary") !== summary) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.preventDefault();

  const from = details.offsetHeight;
  running.get(details)?.cancel();
  const show = !details.open || "closing" in details.dataset;
  if (show) {
    delete details.dataset.closing;
    details.open = true;
  } else {
    details.dataset.closing = "";
  }
  const to = show ? details.offsetHeight : summary.offsetHeight + details.offsetHeight - details.clientHeight;
  details.style.overflow = "hidden";
  const animation = details.animate({ height: [`${from}px`, `${to}px`] }, show ? opening : closing);
  running.set(details, animation);
  animation.onfinish = () => {
    if (running.get(details) !== animation) return;
    running.delete(details);
    details.style.overflow = "";
    if (show) return;
    details.open = false;
    delete details.dataset.closing;
  };
}
