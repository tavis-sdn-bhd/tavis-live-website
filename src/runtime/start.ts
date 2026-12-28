import { countWhenSeen } from "@/components/count-to";
import { easeDetails } from "@/components/details-ease";
import { isMotionPaused, reflectMotion, setMotionPaused, subscribeMotionPaused } from "@/components/motion-state";
import { playScene } from "@/components/v2/scene-play";
import { outside } from "./dom";
import { fitPhones } from "./fit";
import { floatingChat } from "./floating-chat";
import { header } from "./header";
import { wakeIslands } from "./islands";
import { scrollCue } from "./scroll-cue";
import { storeLinks } from "./store-links";
import { journey } from "./story";

/* What a page does in the browser. Pages are finished HTML with no React on them: this script gives the drawn parts
   their behaviour, and loads React only for the parts that need it (src/islands). It is one script for both languages,
   so it holds no copy: words come from the page. */

fitPhones();
storeLinks();
header();
journey();
wakeIslands();
reflectMotion();

for (const scene of outside("[data-scene]")) playScene(scene, scene.dataset.intro === "load" ? "load" : "view");
for (const count of outside("[data-count]")) countWhenSeen(count, Number(count.dataset.count), count.dataset.suffix ?? "");
for (const details of outside<HTMLElement>("details")) {
  if (details instanceof HTMLDetailsElement) details.addEventListener("click", (event) => easeDetails(details, event));
}

const pauses = outside("[data-pause-motion]");
const reflectPause = () => pauses.forEach((button) => button.setAttribute("aria-pressed", String(isMotionPaused())));
for (const button of pauses) button.addEventListener("click", () => setMotionPaused(!isMotionPaused()));
reflectPause();
subscribeMotionPaused(reflectPause);

scrollCue();
floatingChat();

// Tavi holds each pose in the page's own HTML, so moving him can wait until the page is up.
const later = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
later(() => {
  if (outside("[data-tavi]").length > 0) void import("./tavi").then(({ animateTavis }) => animateTavis());
});
