import type { ComponentType, ReactNode } from "react";
import type { IslandName, registry as englishRegistry } from "@/islands/registry";
import type { Timetable } from "@/lib/pages";
import type { ClassTimes } from "./class-times";

/** How far off screen an island starts loading: about a screen ahead, so it is alive before it is reached. */
const NEAR = "100% 0px";

type Registry = typeof englishRegistry;

/** React and everything an island needs, fetched together the first time one wakes. */
let tools: ReturnType<typeof fetchTools> | null = null;
async function fetchTools() {
  const malay = document.documentElement.lang.startsWith("ms");
  const [{ createElement, useEffect }, { hydrateRoot }, { registry, loadRoot }] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    // The Malay twin has the same islands with Malay words in them.
    malay ? import("@/ms/islands/registry") : import("@/islands/registry"),
  ]);
  const IslandRoot = await loadRoot();
  return { createElement, useEffect, hydrateRoot, registry: registry as Registry, IslandRoot };
}

let timetable: Timetable | undefined;
function pageTimetable() {
  const json = document.getElementById("timetable-data")?.textContent;
  // Written by our own build from the same type (islands/page-timetable.tsx).
  if (json) timetable ??= JSON.parse(json) as Timetable;
  return timetable;
}

const waking = new WeakMap<HTMLElement, Promise<void>>();

/** Loads an island's component and hydrates it where it stands. Resolves once React has it. */
function wake(el: HTMLElement): Promise<void> {
  const already = waking.get(el);
  if (already) return already;
  const awake = (async () => {
    tools ??= fetchTools();
    const { createElement, useEffect, hydrateRoot, registry, IslandRoot } = await tools;
    const Component = await registry[el.dataset.island as IslandName]();
    await new Promise<void>((resolve) => {
      // Round the island, not beside it: a second child would change every `useId` in it from the page's.
      function Ready({ children }: { children?: ReactNode }) {
        useEffect(resolve, []);
        return children;
      }
      hydrateRoot(
        el,
        createElement(
          Ready,
          null,
          createElement(IslandRoot, {
            path: el.dataset.path ?? "/",
            timetable: pageTimetable(),
            // The page drew this component from these same props (components/island.tsx).
            children: createElement(Component as ComponentType<object>, JSON.parse(el.dataset.props ?? "{}")),
          }),
        ),
        { identifierPrefix: el.dataset.prefix },
      );
    });
    el.dataset.awake = "";
  })();
  waking.set(el, awake);
  // A chunk that failed to load is tried again at the next chance.
  awake.catch(() => {
    waking.delete(el);
    tools = null;
  });
  return awake;
}

const asleep = (event: Event) => {
  const el = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-island]") : null;
  return el && !("awake" in el.dataset) ? el : null;
};

export function wakeIslands() {
  const islands = [...document.querySelectorAll<HTMLElement>("[data-island]")];
  if (islands.length === 0) return;

  // An island's own box is `display: contents`, so what is watched is the first thing in it. One with nothing to draw
  // yet (a class tag) is watched by what it sits in.
  const near = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        near.unobserve(target);
        for (const el of watched.get(target) ?? []) void wake(el).catch(() => near.observe(target));
      }
    },
    { rootMargin: NEAR },
  );
  const watched = new Map<Element, HTMLElement[]>();
  const watch = (el: HTMLElement) => {
    const box = el.firstElementChild ?? el.parentElement;
    if (!box) return;
    watched.set(box, [...(watched.get(box) ?? []), el]);
    near.observe(box);
  };

  const timed: { el: HTMLElement; classes: ClassTimes }[] = [];
  for (const el of islands) {
    const when = el.dataset.wake;
    if (when === "near") watch(el);
    else if (when !== "touch") timed.push({ el, classes: JSON.parse(when ?? "[]") });
  }

  // An address with a filter in it, or a place to return to (tutor-grid.tsx), changes what the page shows, so its island
  // can't wait to be scrolled to.
  if (location.search || (history.state && "tutorsScroll" in history.state)) {
    for (const el of islands) if (el.dataset.island === "tutor-grid") void wake(el).catch(() => {});
  }

  if (timed.length > 0) void import("./class-times").then(({ onClassDay }) => onClassDay(timed, ({ el }) => watch(el)));

  for (const type of ["pointerover", "pointerdown", "focusin"]) {
    addEventListener(type, (event) => {
      const el = asleep(event);
      if (el) void wake(el).catch(() => {});
    }, { passive: true, capture: true });
  }
  // A press that lands before React has the button is kept, and made again once it does.
  addEventListener("click", (event) => {
    const el = asleep(event);
    const button = event.target instanceof Element ? event.target.closest("button") : null;
    if (!el || !button || button.type === "submit") return;
    event.preventDefault();
    event.stopPropagation();
    void wake(el).then(() => button.click(), () => {});
  }, true);
  addEventListener("submit", (event) => {
    const el = asleep(event);
    if (!el || !(event.target instanceof HTMLFormElement)) return;
    const form = event.target;
    event.preventDefault();
    event.stopPropagation();
    void wake(el).then(() => form.requestSubmit(), () => {});
  }, true);
}
