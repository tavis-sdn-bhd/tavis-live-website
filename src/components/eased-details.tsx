"use client";

import { type ComponentProps, type MouseEvent, useRef } from "react";
import { easeDetails } from "./details-ease";

/** A native <details> whose height eases open and shut instead of jumping. Until it hydrates, and with reduced motion,
    it opens the way the browser opens it. While it shuts it carries `data-closing`, so its marker can turn at the tap
    rather than when the height lands. A tap mid-animation reverses it from where it is. */
export function EasedDetails({ onClick, ...props }: ComponentProps<"details">) {
  const ref = useRef<HTMLDetailsElement>(null);

  function toggle(event: MouseEvent<HTMLDetailsElement>) {
    onClick?.(event);
    if (ref.current) easeDetails(ref.current, event);
  }

  return <details ref={ref} onClick={toggle} {...props} />;
}
