"use client";

import { useContext, useState } from "react";
import { formRange } from "@/lib/content";
import { forms } from "@/lib/pages";
import { nextClass } from "@/lib/tonight";
import { dayNames, weekOf, type Lesson } from "@/lib/tutors";
import { useMalaysiaNow } from "@/lib/use-malaysia-now";
import { Play } from "./icons";
import { subjectDot, subjectKey, subjectLang } from "./subject";
import { TimetableContext } from "./timetable-grid";
import { cx } from "./ui";
import { chunky } from "./v2/ui";

/* The parts of a tutor's card and page that change in the browser: what the clock says is on, and the video. */

/**
 * A tag on the bottom edge of a tutor's photo, clear of their face: "Live now" while one of these lessons runs, or
 * "Tonight" and its start before one later today. Nothing until the clock is read, which each tag
 * does for itself, so the page round it can stay still.
 */
export function Status({ lessons }: { lessons: readonly Lesson[] }) {
  const now = useMalaysiaNow();
  const { closed } = useContext(TimetableContext);
  const next = now && nextClass(weekOf(lessons), now, closed);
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

/** Every class a tutor runs in the week, by form, with the one running now or next today marked. */
export function Week({ lessons }: { lessons: readonly Lesson[] }) {
  const now = useMalaysiaNow();
  const { closed } = useContext(TimetableContext);
  const next = now && nextClass(weekOf(lessons), now, closed);
  const marked = next && next.kind !== "later" ? next : null;
  const byForm = forms.flatMap((form) => {
    const own = lessons.filter((l) => l.form === form);
    return own.length > 0 ? [{ form, lessons: own }] : [];
  });

  if (byForm.length === 0) return <p className="text-muted">No classes on the timetable right now.</p>;
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {byForm.map(({ form, lessons }) => (
        <div key={form} className={cx(chunky, "p-4 sm:p-5")}>
          <h3 className="font-display text-[1.125rem] text-forest">{formRange(form)}</h3>
          <ul className="mt-3 grid gap-1.5">
            {lessons.map((lesson) => {
              const { day, slot } = lesson;
              const current = marked !== null && marked.day === day && marked.slot === slot;
              return (
                <li key={`${day}-${slot.start}-${slot.subject}`} className={cx("flex items-center gap-3 rounded-2xl px-4 py-2.5 text-body-sm", current ? "bg-mint" : "bg-cream")}>
                  <span aria-hidden="true" className={cx("size-2 shrink-0 rounded-full", subjectDot[subjectKey(slot.subject)])} />
                  <span lang={subjectLang(slot.subject)} className="min-w-0 flex-1 truncate font-extrabold text-forest">
                    {slot.subject}
                  </span>
                  <span className={cx("shrink-0 font-semibold", current ? "font-extrabold text-brand-text" : "text-forest")}>
                    {current ? (
                      marked?.kind === "live" ? "Live now" : "Tonight"
                    ) : (
                      <>
                        <span className="sm:hidden">{dayNames[day]?.slice(0, 3)}</span>
                        <span className="max-sm:hidden">{dayNames[day]}</span>
                      </>
                    )}
                  </span>
                  <span className="nums w-[4.25rem] shrink-0 text-right font-semibold text-muted">{slot.start}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A class preview: the video's own frame and a play button, which loads YouTube only when pressed. The frame stays up
    while the player loads, then the player fades in over it and takes focus, so there is no empty box between them. */
export function VideoPreview({ id, name }: { id: string; name: string }) {
  const [stage, setStage] = useState<"poster" | "loading" | "shown" | "playing">("poster");
  const label = `A preview of ${name}’s class`;
  return (
    <div className="relative aspect-video overflow-hidden rounded-[2rem] border-2 border-b-4 border-line bg-forest-deep">
      {stage !== "playing" && (
        <button type="button" onClick={() => setStage("loading")} disabled={stage !== "poster"} className="group absolute inset-0 grid place-items-center">
          <img src={"https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg"} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-forest-deep/50 via-transparent to-transparent" />
          <span className="relative grid size-[clamp(4rem,3rem+4vw,6rem)] place-items-center rounded-full bg-brand text-forest shadow-[0_6px_0_var(--color-brand-ink)] transition-transform duration-200 group-hover:scale-105 group-active:translate-y-1 group-active:shadow-[0_2px_0_var(--color-brand-ink)]">
            <Play className="ml-[8%] size-[42%]" />
          </span>
          <span className="sr-only">{label}</span>
        </button>
      )}
      {stage !== "poster" && (
        <iframe
          src={"https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0"}
          title={label}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          onLoad={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setStage((s) => (s === "loading" ? "shown" : s));
          }}
          onTransitionEnd={(event) => event.propertyName === "opacity" && setStage("playing")}
          className={cx("absolute inset-0 size-full transition-opacity duration-200 ease-out-quart", stage === "loading" && "opacity-0")}
        />
      )}
    </div>
  );
}
