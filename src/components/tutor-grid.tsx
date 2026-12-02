"use client";

import { AnimatePresence, motion } from "motion/react";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { formRange } from "@/lib/content";
import { credentialDot, forms, tutorsPage, type Form } from "@/lib/pages";
import { dayNames, lessonsIn, roster, subjectsOn, teaches, type RosterTutor } from "@/lib/tutors";
import { useMalaysiaNow } from "@/lib/use-malaysia-now";
import { setQuery, useQuery } from "@/lib/use-query";
import { easeOutExpo } from "./motion";
import { subjectDot, subjectKey, subjectLang } from "./subject";
import { TimetableContext } from "./timetable-grid";
import { Portrait, Status, Subjects, TutorSheet, field } from "./tutor-sheet";
import { cx } from "./ui";
import { chunky } from "./v2/ui";

const chip = "tap inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full border-2 px-4 font-display text-[0.8125rem] uppercase tracking-[0.05em]";
const on = "border-sky bg-sky/10 text-sky-ink";
const off = "border-line text-muted hover:border-line-strong hover:text-forest";
/* Phones swipe a row of chips sideways rather than stacking rows of them. */
const chipRow = "mx-auto flex max-w-[60rem] gap-2 max-sm:-mx-4 max-sm:overflow-x-auto max-sm:overscroll-x-contain max-sm:px-4 max-sm:pb-2 max-sm:[scrollbar-width:none] sm:flex-wrap sm:justify-center";

const formIn = (value: string | null | undefined) => forms.find((f) => String(f) === value) ?? null;

/**
 * Every tutor as a card, from their profile and the timetable: choose a form to see who teaches it and when, then a
 * subject. The choice lives in the address (?form=4&subject=Sejarah), and a card opens the tutor's sheet (?tutor=…),
 * so each view can be shared, linked to, and left with Back.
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
  // Whether the open sheet added its own history entry, which closing it should then step back over.
  const pushed = useRef(false);

  const form = formIn(query?.get("form"));
  const subjects = subjectsOn(tutors, timetable, form);
  const asked = query?.get("subject") ?? null;
  const subject = asked !== null && subjects.includes(asked) ? asked : null;
  const shown = tutors.filter((t) => teaches(t, { form, subject }));
  const open = tutors.find((t) => t.slug === query?.get("tutor")) ?? null;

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

  function openSheet(tutor: RosterTutor) {
    pushed.current = true;
    setQuery({ tutor: tutor.slug }, { push: true });
  }

  function closeSheet() {
    if (!new URLSearchParams(window.location.search).has("tutor")) return;
    if (pushed.current) window.history.back();
    else setQuery({ tutor: null });
    pushed.current = false;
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
              <TutorCard tutor={tutor} form={form} now={now} onOpen={() => openSheet(tutor)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <TutorSheet tutor={open} now={now} onClose={closeSheet} />
    </>
  );
}

function TutorCard({ tutor, form, now, onOpen }: { tutor: RosterTutor; form: Form | null; now: ReturnType<typeof useMalaysiaNow>; onOpen: () => void }) {
  const lessons = lessonsIn(tutor, form);
  const taughtForms = forms.filter((f) => tutor.lessons.some((l) => l.form === f));

  return (
    <article className={cx(chunky, "relative flex h-full flex-col overflow-hidden transition-[border-color,translate] duration-200 has-[button:hover]:-translate-y-0.5 has-[button:hover]:border-line-strong has-[button:focus-visible]:border-sky")}>
      <div className={cx("relative aspect-square sm:aspect-[4/3]", field[subjectKey(tutor.subjects[0])])}>
        <Portrait tutor={tutor} sizes="200px" alt={`${tutor.name}, Tavis tutor`} />
        <Status lessons={lessons} now={now} />
      </div>
      <div className="@container flex flex-1 flex-col p-3.5 sm:p-5">
        <h3 className="text-[1.125rem] leading-tight text-forest sm:text-[1.375rem]">
          {/* The whole card is this button's target. */}
          <button type="button" aria-haspopup="dialog" onClick={onOpen} className="text-left outline-none after:absolute after:inset-0 after:content-['']">
            {tutor.name}
          </button>
        </h3>
        {tutor.credential && (
          <p className="mt-1 text-small font-semibold text-muted">
            {tutor.credential.split(credentialDot).map((part, i) => (
              <span key={part} className="max-sm:block">
                {i > 0 && <span className="max-sm:hidden">{credentialDot}</span>}
                {part}
              </span>
            ))}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="border-t-2 border-line pt-3">
            {form === null ? (
              <>
                <Subjects names={tutor.subjects} className="text-small" />
                {taughtForms.length > 0 && (
                  <p className="nums mt-1.5 text-caption font-semibold text-muted">
                    <span aria-hidden="true">{taughtForms.map((f) => "F" + f).join(" · ")}</span>
                    <span className="sr-only">{taughtForms.map((f) => formRange(f)).join(", ")}</span>
                  </p>
                )}
              </>
            ) : (
              <ul className="grid gap-2">
                {lessons.map(({ day, slot }) => (
                  <li key={`${day}-${slot.start}-${slot.subject}`} className="text-small leading-tight">
                    <span className="flex items-center gap-1.5 font-bold text-forest">
                      <span aria-hidden="true" className={cx("size-1.5 shrink-0 rounded-full", subjectDot[subjectKey(slot.subject)])} />
                      <span lang={subjectLang(slot.subject)} className="min-w-0 truncate">
                        {slot.subject}
                      </span>
                    </span>
                    <span className="nums mt-0.5 block pl-3 font-semibold text-muted">
                      <span className="lg:hidden">{dayNames[day]?.slice(0, 3)}</span>
                      <span className="max-lg:hidden">{dayNames[day]}</span> {slot.start}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
