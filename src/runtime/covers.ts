/** What a floating button must never sit on: a control, a heading, or what is marked `data-chat-avoid` (the practice
    demo's phone, the tutors' names), which it would hide part of. */
const control = "a, button, summary, input, textarea, select, label, h1, h2, h3, [role=button], [role=tab], [data-chat-avoid]";

/** Whether `spot`, a floating button's place on the screen, has a control under it. `own` is the button itself. */
export function covers(spot: Element, own: string) {
  const box = spot.getBoundingClientRect();
  if (!box.width) return false;
  return [0.02, 0.35, 0.65, 0.98].some((fx) =>
    [0.04, 0.5, 0.96].some((fy) =>
      document.elementsFromPoint(box.left + box.width * fx, box.top + box.height * fy).some((el) => !el.closest(own) && el.closest(control) !== null),
    ),
  );
}
