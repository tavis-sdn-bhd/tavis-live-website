import { nextClassDate } from "@/components/phone-app/class-date";
import { DEVICE } from "@/components/phone-app/device-size";
import { outside } from "./dom";

/** Scales each phone (phone.tsx) and app tile (app-stage.tsx) to its box, and again whenever the box changes size. */
export function fitPhones() {
  const fit = (box: HTMLElement, width: number) => {
    if (!width) return;
    if (box.dataset.fit) {
      box.style.setProperty("--fit", String(width / Number(box.dataset.fit)));
      return;
    }
    box.style.setProperty("--zoom", String(width / DEVICE.w));
    // The coded app waits in a <template> until its box is one that shows.
    const waiting = box.querySelector("template");
    if (waiting) {
      waiting.replaceWith(waiting.content.cloneNode(true));
      // Its home screen names the next class, which only the visitor's clock can.
      for (const date of box.querySelectorAll<HTMLElement>("[data-class]")) {
        const [weekday = 0, minute = 0] = (date.dataset.class ?? "").split(" ").map(Number);
        date.textContent = nextClassDate(Date.now(), weekday, minute);
      }
    }
    box.firstElementChild?.classList.remove("invisible");
  };
  const resized = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) if (target instanceof HTMLElement) fit(target, contentRect.width);
  });
  // The first report comes before the next paint, for every box in one pass.
  for (const box of outside("[data-phone], [data-fit]")) resized.observe(box);
}
