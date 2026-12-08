"use client";

import { AnimatePresence, motion } from "motion/react";
import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { formRange } from "@/lib/content";
import { forms, tutorsPage, type Form } from "@/lib/pages";
import { roster, subjectName, subjectsOn, teaches } from "@/lib/tutors";
import { useMalaysiaNow } from "@/lib/use-malaysia-now";
import { setQuery, useQuery } from "@/lib/use-query";
import { easeOutExpo } from "./motion";
import { subjectLang } from "./subject";
import { TimetableContext } from "./timetable-grid";
import { TutorCard } from "./tutor-parts";
import { cx } from "./ui";

const chip = "tap inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border-2 px-4 font-display text-[0.8125rem] uppercase tracking-[0.05em]";
const on = "border-sky bg-sky/10 text-sky-ink";
const off = "border-line text-muted hover:border-line-strong hover:text-forest";
/* Phones swipe a row of chips sideways rather than stacking rows of them. */
const chipRow = "mx-auto flex max-w-[60rem] gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:px-4 max-sm:pb-2 max-sm:[scrollbar-width:none] sm:flex-wrap sm:justify-center";

const formIn = (value: string | null | undefined) => forms.find((f) => String(f) === value) ?? null;

/** Where the visitor had scrolled, kept on this history entry, so it comes back with Back and never on a fresh visit. */
function saveScroll() {
  window.history.replaceState({ ...window.history.state, tutorsScroll: Math.round(window.scrollY) }, "");
}
function savedScroll(): number {
  const state: unknown = window.history.state;
  const y = typeof state === "object" && state !== null && "tutorsScroll" in state ? state.tutorsScroll : null;
  return typeof y === "number" ? y : 0;
}
let scrollRestored = false;

/**
 * Every tutor as a card, from their profile and the timetable: choose a form to see who teaches it and when, then a
 * subject. The choice lives in the address (?form=4&subject=Sejarah), so a view can be shared, and Back from a
 * tutor's page returns to it.
 */
export function TutorGrid() {
  const timetable = useContext(TimetableContext);
  const tutors = useMemo(() => roster(timetable), [timetable]);
  const query = useQuery();
  const now = useMalaysiaNow();
  // Cards move from the first filter on, but not when a shared link's filter applies as the page hydrates: the switch
  // from the static page's query to the real one renders before this effect turns moving on.
  const [moving, setMoving] = useState(false);
  useEffect(() => setMoving(true), []);

  const form = formIn(query?.get("form"));
  const subjects = subjectsOn(tutors, timetable, form);
  // A link shared from the other language names the subject in that language's spelling.
  const raw = query?.get("subject");
  const asked = raw ? subjectName(raw) : null;
  const subject = asked !== null && subjects.includes(asked) ? asked : null;
  const shown = tutors.filter((t) => teaches(t, { form, subject }));

  // Back to a filtered list without the back/forward cache reloads the page, and the browser restores the scroll
  // against the static HTML's full list before the filter shortens it. The position is saved on leaving and put back
  // once the filtered grid is drawn, once per page load.
  const hydrated = query !== null;
  useLayoutEffect(() => {
    if (!hydrated) return;
    if (!scrollRestored) {
      const y = savedScroll();
      // Instant: the page scrolls smoothly by default, which would glide down from the top.
      if (y > 0) window.scrollTo({ top: y, behavior: "instant" });
    }
    scrollRestored = true;
    window.addEventListener("pagehide", saveScroll);
    return () => window.removeEventListener("pagehide", saveScroll);
  }, [hydrated]);

  // On phones the chip rows swipe, so a chosen chip, from a shared link or Back, is brought into its row's view.
  const rows = useRef<HTMLDivElement>(null);
  useEffect(() => {
    for (const row of rows.current?.querySelectorAll<HTMLElement>("[role=group]") ?? []) {
      const pressed = row.querySelector<HTMLElement>("[aria-pressed=true]");
      if (pressed) row.scrollLeft = pressed.offsetLeft - row.offsetLeft - (row.clientWidth - pressed.offsetWidth) / 2;
    }
  }, [form, subject]);

  function filter(next: { form: Form | null; subject: string | null }) {
    // A subject the new form doesn't have would hide every card, so it goes.
    const keeps = next.subject !== null && subjectsOn(tutors, timetable, next.form).includes(next.subject);
    setQuery({ form: next.form === null ? null : String(next.form), subject: keeps ? next.subject : null });
  }

  return (
    <>
      <div ref={rows}>
        <div role="group" aria-label="Show tutors by form" data-reflows className={chipRow}>
          <button type="button" aria-pressed={form === null} onClick={() => filter({ form: null, subject })} className={cx(chip, form === null ? on : off)}>
            {tutorsPage.list.allForms}
          </button>
          {forms.map((f) => (
            <button key={f} type="button" aria-pressed={form === f} onClick={() => filter({ form: f, subject })} className={cx(chip, form === f ? on : off)}>
              {formRange(f)}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Show tutors by subject" data-reflows className={cx(chipRow, "mt-2 sm:mt-3")}>
          <button type="button" aria-pressed={subject === null} onClick={() => filter({ form, subject: null })} className={cx(chip, subject === null ? on : off)}>
            {tutorsPage.list.all}
          </button>
          {subjects.map((name) => (
            <button key={name} type="button" lang={subjectLang(name)} aria-pressed={subject === name} onClick={() => filter({ form, subject: name })} className={cx(chip, subject === name ? on : off)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {`${shown.length} of ${tutors.length} tutors shown`}
      </p>

      {/* Flex, not grid, so a short last row sits centred. */}
      <ul className="mx-auto mt-10 flex max-w-[66rem] flex-wrap justify-center gap-3 sm:mt-12 sm:gap-5">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map((tutor) => (
            <motion.li
              key={tutor.slug}
              layout={moving}
              exit={moving ? { opacity: 0, scale: 0.94, transition: { duration: 0.18 } } : undefined}
              transition={{ duration: 0.5, ease: easeOutExpo }}
              className="w-[calc(50%-0.375rem)] sm:w-[calc(50%-0.625rem)] lg:w-[calc(25%-0.9375rem)]"
            >
              <TutorCard tutor={tutor} form={form} now={now} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
