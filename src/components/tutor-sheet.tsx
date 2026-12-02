"use client";

import { Image } from "@/components/image";
import { useEffect, useId, useRef } from "react";
import { formRange, whatsappWith } from "@/lib/content";
import { forms } from "@/lib/pages";
import { nextClass, type Moment } from "@/lib/tonight";
import { dayNames, weekOf, type Lesson, type RosterTutor } from "@/lib/tutors";
import { Close } from "./icons";
import { Mascot } from "./mascot";
import { subjectDot, subjectKey, subjectLang, type SubjectKey } from "./subject";
import { cx } from "./ui";
import { Button } from "./v2/ui";

/* Literal class names so Tailwind sees them: a pale field in the tutor's first subject's colour. */
export const field: Record<SubjectKey, string> = {
  sci: "bg-sci/15",
  math: "bg-math/15",
  bm: "bg-bm/15",
  en: "bg-en/15",
  hist: "bg-hist/20",
  acc: "bg-acc/15",
};

/** The tutor's cutout standing on the bottom of its field, or Tavi waving in for a tutor with no portrait yet. */
export function Portrait({ tutor, sizes, alt }: { tutor: RosterTutor; sizes: string; alt: string }) {
  if (!tutor.portrait) return <Mascot mood="wave" outfit="school" decorative className="absolute bottom-[6%] left-1/2 w-[58%] -translate-x-1/2" />;
  return (
    <Image
      src={tutor.portrait.src}
      alt={alt}
      width={tutor.portrait.w}
      height={tutor.portrait.h}
      sizes={sizes}
      className="absolute bottom-0 left-1/2 h-[92%] w-auto max-w-none -translate-x-1/2 object-contain object-bottom"
    />
  );
}

/** A tutor's subjects as a line of words, each after its colour's dot. */
export function Subjects({ names, className }: { names: readonly string[]; className?: string }) {
  return (
    <p className={cx("flex flex-wrap gap-x-3 gap-y-1 font-bold text-forest", className)}>
      {names.map((name) => (
        <span key={name} lang={subjectLang(name)} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={cx("size-1.5 shrink-0 rounded-full", subjectDot[subjectKey(name)])} />
          {name}
        </span>
      ))}
    </p>
  );
}

/**
 * A tag on the bottom edge of a tutor's photo, clear of their face: "Live now" while one of these lessons runs, or
 * "Tonight" and its start before one later today. Nothing until the clock is read.
 */
export function Status({ lessons, now }: { lessons: readonly Lesson[]; now: Moment | null }) {
  const next = now && nextClass(weekOf(lessons), now);
  if (!next || next.kind === "later") return null;
  const live = next.kind === "live";
  return (
    <p
      className={cx(
        "absolute bottom-0 left-1/2 z-10 inline-flex -translate-x-1/2 translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-b-[3px] px-3 py-1 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em]",
        live ? "border-brand-ink bg-brand text-forest" : "border-line bg-paper text-forest",
      )}
    >
      <span aria-hidden="true" className="relative grid size-1.5 place-items-center">
        {live && <span className="absolute inset-[-2px] animate-ping rounded-full bg-paper motion-reduce:hidden" />}
        <span className={cx("size-1.5 rounded-full", live ? "bg-forest" : "bg-brand-ink")} />
      </span>
      {live ? "Live now" : "Tonight"}
      {!live && <span className="nums font-bold normal-case tracking-normal text-muted">{next.slot.start}</span>}
    </p>
  );
}

/**
 * One tutor in a modal sheet: who they are, every class they run each week by form, and a WhatsApp message to ask
 * about joining. A bottom sheet on phones, a centred card from sm. Open while `tutor` is set; `onClose` runs when
 * the visitor closes it (Escape, the close button or the backdrop), and closes it by clearing `tutor`.
 */
export function TutorSheet({ tutor, now, onClose }: { tutor: RosterTutor | null; now: Moment | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const isOpen = tutor !== null;
  useEffect(() => {
    const sheet = dialog.current;
    if (!sheet) return;
    if (!isOpen) {
      if (sheet.open) sheet.close();
      return;
    }
    if (!sheet.open) {
      sheet.showModal();
      // The sheet itself takes focus, so Tab starts at its close button without that button looking pressed on open.
      sheet.focus();
    }
    // The page holds still behind the sheet, as it does behind the header's menu.
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = overflow;
    };
  }, [isOpen]);

  const byForm = tutor ? forms.flatMap((form) => {
    const lessons = tutor.lessons.filter((l) => l.form === form);
    return lessons.length > 0 ? [{ form, lessons }] : [];
  }) : [];

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      tabIndex={-1}
      onClose={onClose}
      // The dialog's own box is only reached past its content, on the backdrop.
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      className="m-0 mt-auto max-h-[92svh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-sheet bg-paper p-0 text-ink outline-none backdrop:bg-forest-deep/50 sm:m-auto sm:max-w-[40rem] sm:rounded-sheet"
    >
      {tutor && (
        <div className="relative">
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="tap absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full bg-paper text-forest shadow-[0_2px_0_rgb(0_0_0/0.08)] hover:bg-cream"
          >
            <Close className="size-5" />
          </button>

          <div className="sm:flex">
            <div className={cx("relative h-56 shrink-0 sm:h-auto sm:min-h-72 sm:w-[42%]", field[subjectKey(tutor.subjects[0])])}>
              <Portrait tutor={tutor} sizes="(min-width: 640px) 270px, 100vw" alt="" />
              <Status lessons={tutor.lessons} now={now} />
            </div>
            <div className="flex flex-col p-5 sm:p-7 sm:pr-16">
              <h2 id={titleId} className="text-[1.75rem] leading-tight text-forest">
                {tutor.name}
              </h2>
              {tutor.credential && <p className="mt-1.5 font-semibold text-muted">{tutor.credential}</p>}
              <Subjects names={tutor.subjects} className="mt-4 text-body-sm" />
            </div>
          </div>

          <div className="p-5 pt-2 sm:p-7 sm:pt-6">
            <h3 className="label text-muted">Weekly classes</h3>
            {byForm.length === 0 ? (
              <p className="mt-3 text-body-sm text-muted">No classes on the timetable right now.</p>
            ) : (
              <div className="mt-3 grid gap-4">
                {byForm.map(({ form, lessons }) => (
                  <div key={form}>
                    <h4 className="font-display text-body-sm text-forest">
                      {formRange(form)}
                    </h4>
                    <ul className="mt-1.5 grid gap-1.5">
                      {lessons.map(({ day, slot }) => (
                        <li key={`${day}-${slot.start}-${slot.subject}`} className="flex items-center gap-3 rounded-2xl bg-cream px-4 py-2.5 text-body-sm">
                          <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", subjectDot[subjectKey(slot.subject)])} />
                          <span lang={subjectLang(slot.subject)} className="min-w-0 flex-1 truncate font-extrabold text-forest">
                            {slot.subject}
                          </span>
                          <span className="shrink-0 font-semibold text-forest">
                            <span className="sm:hidden">{dayNames[day]?.slice(0, 3)}</span>
                            <span className="max-sm:hidden">{dayNames[day]}</span>
                          </span>
                          <span className="nums w-[4.25rem] shrink-0 text-right font-semibold text-muted sm:w-[8.5rem]">
                            <span className="sm:hidden">{slot.start}</span>
                            <span className="max-sm:hidden">
                              {slot.start} – {slot.end}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
              <Button href={whatsappWith(`I'd like to ask about ${tutor.name}'s classes. My child is in Form `)} size="lg">
                {`Ask about ${tutor.name}’s classes`}
              </Button>
              <Button href="/online-tuition#timetable" tone="white" size="lg">
                See the timetable
              </Button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
