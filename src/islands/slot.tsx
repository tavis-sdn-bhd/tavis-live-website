import { createContext, useContext, useId, type ComponentType, type ReactNode } from "react";
import { TimetableContext } from "@/components/timetable-grid";
import { usePathname } from "@/lib/pathname";
import type { IslandName } from "./registry";
import { IslandRoot } from "./root";

/**
 * When an island comes alive:
 * - `near`: as it nears the screen.
 * - `touch`: when the visitor points at it, taps it or tabs into it.
 * - a list of `[day, end]`: as `near`, but only while one of those classes is still to end today (day 0 is Monday, `end`
 *   counts minutes from midnight), since at any other time it would draw what the page already shows.
 */
export type Wake = "near" | "touch" | ReadonlyArray<readonly [day: number, end: number]>;

type RenderSlot = (island: { name: IslandName; wake: Wake; path: string; props: object; prefix: string; content: ReactNode }) => ReactNode;

/** Provided while a page is built (components/island.tsx). In the browser, and inside another island, there is none, and
    a component is simply itself. */
export const SlotContext = createContext<RenderSlot | null>(null);

/**
 * A component that needs React in the browser, on a page that has none. Pages are sent as finished HTML; the page
 * carries this one's markup too, and src/runtime/islands.ts loads React for it when its `wake` comes. An effect or a
 * handler outside an island never runs on the site. Props are sent as JSON.
 */
export function slot<P extends object>(name: IslandName, Component: ComponentType<P>, wake: Wake | ((props: P) => Wake)) {
  function Slot(props: P) {
    const render = useContext(SlotContext);
    const path = usePathname();
    const timetable = useContext(TimetableContext);
    const prefix = useId();
    if (!render) return <Component {...props} />;
    const content = (
      <IslandRoot path={path} timetable={timetable}>
        <Component {...props} />
      </IslandRoot>
    );
    return render({ name, wake: typeof wake === "function" ? wake(props) : wake, path, props, prefix, content });
  }
  return Slot;
}
