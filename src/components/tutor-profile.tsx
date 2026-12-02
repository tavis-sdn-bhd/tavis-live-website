"use client";

import { useContext, useMemo } from "react";
import { whatsappWith } from "@/lib/content";
import { forms } from "@/lib/pages";
import { relatedTutors, roster } from "@/lib/tutors";
import { useMalaysiaNow } from "@/lib/use-malaysia-now";
import { DesignLink } from "./design-link";
import { ArrowLeft } from "./icons";
import { subjectKey } from "./subject";
import { TimetableContext } from "./timetable-grid";
import { Portrait, Status, Subjects, TutorCard, VideoPreview, Week, field } from "./tutor-parts";
import { cx } from "./ui";
import { Button, Centered, Section, bLowercase } from "./v2/ui";

/**
 * A tutor's own page: who they are beside their portrait, a preview of one of their classes when there is one, their
 * week from the timetable, and other tutors to meet. A section with nothing to show, such as the video for most
 * tutors, is left out rather than left empty.
 */
export function TutorProfile({ slug }: { slug: string }) {
  const timetable = useContext(TimetableContext);
  const tutors = useMemo(() => roster(timetable), [timetable]);
  const now = useMalaysiaNow();
  const tutor = tutors.find((t) => t.slug === slug);
  // Each page is built from this same roster, so a tutor is always found; the guard is for the type.
  if (!tutor) return null;
  const more = relatedTutors(tutors, tutor, 4);
  const taught = forms.filter((f) => tutor.lessons.some((l) => l.form === f));

  return (
    <>
      <section id="top" className="overflow-x-clip pb-[clamp(3.5rem,2rem+5vw,6rem)] pt-6 sm:pt-10">
        <div className="shell">
          <DesignLink href="/tutors" className="tap inline-flex min-h-11 items-center gap-2 font-display text-body-sm text-muted hover:text-forest">
            <ArrowLeft className="size-4" />
            All tutors
          </DesignLink>

          <div className="mt-4 grid items-center gap-x-16 gap-y-12 sm:mt-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <div className={cx("intro-pop relative mx-auto aspect-[5/4] w-full max-w-[30rem] rounded-[2.5rem] lg:aspect-[4/5] lg:max-w-none", field[subjectKey(tutor.subjects[0])])}>
              <div className="absolute inset-0 overflow-hidden rounded-[2.5rem]">
                <Portrait tutor={tutor} priority sizes="(min-width: 1024px) 440px, 80vw" alt="" />
              </div>
              <Status lessons={tutor.lessons} now={now} />
            </div>

            <div className="text-center lg:text-left">
              <Subjects names={tutor.subjects} className="justify-center text-body-sm lg:justify-start" />
              <h1 className={cx("mt-4 text-[clamp(2.375rem,1.6rem+2.6vw,3.875rem)] leading-[1] text-brand-ink text-balance", bLowercase)}>{tutor.name}</h1>
              {tutor.credential && <p className="mt-3 font-display text-[1.125rem] text-forest">{tutor.credential}</p>}
              {taught.length > 0 && (
                <dl className="mx-auto mt-6 grid w-fit grid-cols-2 divide-x-2 divide-line rounded-2xl border-2 border-line lg:mx-0">
                  <div className="px-5 py-3">
                    <dt className="label text-muted">Forms</dt>
                    <dd className="nums mt-1 font-display text-[1.375rem] text-forest">{taught.join(" · ")}</dd>
                  </div>
                  <div className="px-5 py-3">
                    <dt className="label text-muted">Classes a week</dt>
                    <dd className="nums mt-1 font-display text-[1.375rem] text-forest">{tutor.lessons.length}</dd>
                  </div>
                </dl>
              )}
              {tutor.intro && <p className="mx-auto mt-6 max-w-[38rem] text-left text-[clamp(1.0625rem,1rem+0.3vw,1.1875rem)] leading-relaxed text-pretty text-ink lg:mx-0">{tutor.intro}</p>}
              <div className="mx-auto mt-9 grid w-full max-w-[21rem] gap-3 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center lg:justify-start">
                <Button href={whatsappWith(`I'd like to ask about ${tutor.name}'s classes. My child is in Form `)} size="lg">
                  {`Ask about ${tutor.name}’s classes`}
                </Button>
                <Button href="#classes" tone="white" size="lg">
                  See their classes
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {tutor.video && (
        <Section band="sky">
          <div className="shell">
            <Centered band="sky" title={`See ${tutor.name} teach.`} body="A short preview from one of their classes." />
            <div className="mx-auto mt-10 max-w-[56rem] sm:mt-12">
              <VideoPreview id={tutor.video} name={tutor.name} />
            </div>
          </div>
        </Section>
      )}

      <Section id="classes">
        <div className="shell">
          <Centered title={`${tutor.name}’s week.`} body="Live evening classes, each one recorded to rewatch." />
          <div className="mx-auto mt-10 max-w-[56rem] sm:mt-12">
            <Week lessons={tutor.lessons} now={now} />
          </div>
          <div className="mt-8 text-center">
            <Button href="/online-tuition#timetable" tone="white" size="lg">
              See the timetable
            </Button>
          </div>
        </div>
      </Section>

      <Section band="mint">
        <div className="shell">
          <Centered band="mint" title="More tutors." />
          <ul className="mx-auto mt-10 grid max-w-[66rem] grid-cols-2 gap-3 sm:mt-12 sm:gap-5 lg:grid-cols-4">
            {more.map((t) => (
              <li key={t.slug}>
                <TutorCard tutor={t} form={null} now={now} />
              </li>
            ))}
          </ul>
          <div className="mt-8 text-center">
            <Button href="/tutors" size="lg">
              See all tutors
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
