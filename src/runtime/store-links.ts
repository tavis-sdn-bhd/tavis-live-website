import { links } from "@/lib/content";
import { detectPlatform, storeFor } from "@/lib/platform";
import { outside } from "./dom";

/** Points each "Get Tavis" button (v2/get-button.tsx) at the visitor's own store on a phone and at the web app's sign-up
    form, in a new tab, on a desktop. The page itself links them to /get, which works out the same. On Android, Google's
    badge goes first (store-badges.tsx). */
export function storeLinks() {
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
  const newTab = document.getElementById("new-tab");
  for (const link of outside<HTMLAnchorElement>("a[data-get]")) {
    if (platform) {
      link.href = storeFor[platform];
      continue;
    }
    link.href = links.signUp;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    if (newTab instanceof HTMLTemplateElement) link.appendChild(newTab.content.cloneNode(true));
  }
  if (platform !== "android") return;
  for (const apple of outside<HTMLAnchorElement>("a[data-badge=apple]")) {
    apple.nextElementSibling?.insertAdjacentElement("afterend", apple);
    // The clear space round Apple's badge stays on the outer side of the pair.
    const inner = "pl-[calc(var(--badge)*0.244)]";
    if (apple.classList.contains(inner)) apple.classList.replace(inner, "pr-[calc(var(--badge)*0.244)]");
  }
}
