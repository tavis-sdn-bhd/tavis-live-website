export type Intro = "view" | "load";

/** Runs a scene (scene.tsx) already on the page: its intro, and its loops only while it is on screen. Returns how to stop. */
export function playScene(el: HTMLElement, intro: Intro): () => void {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "paused";
  // Told where the scene is by the observer's first report, not by measuring it, which would lay out every scene on the
  // page at once.
  let placed = intro === "load" || still;
  const play = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return;
      el.dataset.scene = "play";
      play.disconnect();
    },
    { threshold: 0.33 },
  );
  const onScreen = new IntersectionObserver(([entry]) => {
    if (!entry) return;
    el.toggleAttribute("data-offscreen", !entry.isIntersecting);
    if (placed) return;
    placed = true;
    if (entry.isIntersecting) return;
    el.dataset.scene = "armed";
    play.observe(el);
  });
  onScreen.observe(el);
  return () => {
    onScreen.disconnect();
    play.disconnect();
  };
}
