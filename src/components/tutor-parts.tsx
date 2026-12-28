import { Image } from "@/components/image";
import { formRange } from "@/lib/content";
import { credentialDot, forms, type Form } from "@/lib/pages";
import { dayNames, lessonsIn, tutorHref, type RosterTutor } from "@/lib/tutors";
import { DesignLink } from "./design-link";
import { Mascot } from "./mascot";
import { subjectDot, subjectKey, subjectLang, type SubjectKey } from "./subject";
import { Status } from "@/islands/tutor";
import { cx } from "./ui";
import { chunky } from "./v2/ui";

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
export function Portrait({ tutor, sizes, alt, priority }: { tutor: RosterTutor; sizes: string; alt: string; priority?: boolean }) {
  if (!tutor.portrait) return <Mascot mood="wave" outfit="school" decorative className="absolute bottom-[6%] left-1/2 w-[58%] -translate-x-1/2" />;
  return (
    <Image
      src={tutor.portrait.src}
      alt={alt}
      width={tutor.portrait.w}
      height={tutor.portrait.h}
      sizes={sizes}
      priority={priority}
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

/** A tutor as a card that links to their page. With a form chosen, it lists their classes for that form. */
export function TutorCard({ tutor, form }: { tutor: RosterTutor; form: Form | null }) {
  const lessons = lessonsIn(tutor, form);
  const taughtForms = forms.filter((f) => tutor.lessons.some((l) => l.form === f));

  return (
    <article className={cx(chunky, "relative flex h-full flex-col overflow-hidden transition-[border-color,translate] duration-200 has-[a:hover]:-translate-y-0.5 has-[a:hover]:border-line-strong has-[a:focus-visible]:border-sky")}>
      <div className={cx("relative aspect-square sm:aspect-[4/3]", field[subjectKey(tutor.subjects[0])])}>
        <Portrait tutor={tutor} sizes="200px" alt={`${tutor.name}, Tavis tutor`} />
        <Status lessons={lessons} />
      </div>
      <div className="@container flex flex-1 flex-col p-3.5 sm:p-5">
        <h3 className="text-[1.125rem] leading-tight text-forest sm:text-[1.375rem]">
          {/* The whole card is this link's target. */}
          <DesignLink href={tutorHref(tutor)} className="outline-none after:absolute after:inset-0 after:content-['']">
            {tutor.name}
          </DesignLink>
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
