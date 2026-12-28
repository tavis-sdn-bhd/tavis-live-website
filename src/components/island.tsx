import type { ComponentType, ContextType } from "react";
import { renderToString } from "react-dom/server";
import { SlotContext } from "@/islands/slot";
import { PathnameContext } from "@/lib/pathname";
import { MotionProvider } from "./motion";

/** An island's markup inside a finished page, for src/runtime/islands.ts to find. It is drawn as a React root of its
    own, with its own id prefix, so the browser can hydrate it alone and `useId` agrees on both sides. */
const drawIsland: NonNullable<ContextType<typeof SlotContext>> = ({ name, wake, path, props, prefix, content }) => {
  const id = `${name}${prefix}`;
  return (
    <div
      className="contents"
      data-island={name}
      data-wake={typeof wake === "string" ? wake : JSON.stringify(wake)}
      data-path={path}
      data-props={JSON.stringify(props)}
      data-prefix={id}
      // Our own components' markup, drawn here at build time.
      dangerouslySetInnerHTML={{ __html: renderToString(content, { identifierPrefix: id }) }}
    />
  );
};

/** A component as a root of an Astro page: finished HTML with no React, holding the islands that wake on their own
    (src/islands). Roots share no React context, so each one brings the path being viewed, which Astro passes as `path`,
    and the site's motion settings. Only the build runs this file, as it brings React's server renderer. */
export function island(Component: ComponentType) {
  function Root({ path }: { path: string }) {
    return (
      <SlotContext value={drawIsland}>
        <PathnameContext value={path}>
          <MotionProvider>
            <Component />
          </MotionProvider>
        </PathnameContext>
      </SlotContext>
    );
  }
  Root.displayName = `Island(${Component.displayName ?? Component.name})`;
  return Root;
}
