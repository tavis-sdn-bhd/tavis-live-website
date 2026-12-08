import { forms, minutes, tuitionPage, type Form, type Slot, type Timetable, type Tutor } from "./pages";

/** The timetable's weekdays in the page's language; the Malay site swaps these words like any other copy. */
export const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** One class a tutor runs: a timetable slot, with the form and weekday (0 is Monday) it sits under. */
export type Lesson = { readonly form: Form; readonly day: number; readonly slot: Slot };

export type Portrait = Pick<Tutor, "src" | "w" | "h">;

/**
 * A tutor as the tutors page shows them: Tavis's profile of them joined to the classes the timetable gives them.
 * The timetable is free text in the CMS, so it can name a tutor with no profile yet; they come with no portrait.
 */
export type RosterTutor = {
  readonly name: string;
  readonly slug: string;
  /** The profile's subjects, then any other subject they teach on the timetable. The first sets the card's colour. */
  readonly subjects: readonly [string, ...string[]];
  readonly credential?: string;
  readonly intro?: string;
  /** The YouTube id of a short preview of their class. */
  readonly video?: string;
  readonly portrait: Portrait | null;
  /** In week order: by day, then start time, then form. */
  readonly lessons: readonly Lesson[];
};

/** Which tutors to show: those with a class in `form`, and a class of `subject` (in that form, when one is chosen). */
export type Filter = { readonly form: Form | null; readonly subject: string | null };

/**
 * The page's own name for a subject the profiles and the timetable may spell differently: the Malay site's copy calls
 * English "Bahasa Inggeris" while the CMS timetable says "English". The Malay site translates the value, not the keys.
 */
const spellings: Record<string, string> = { English: "English", "Bahasa Inggeris": "English" };
export const subjectName = (name: string) => spellings[name] ?? name;


/** A YouTube link's video id, from a watch, youtu.be, embed or Shorts link: "https://youtu.be/qvSalB3BdF4" → "qvSalB3BdF4". */
function youtubeId(link: string) {
  const url = new URL(link);
  const path = /^\/(?:embed|shorts)\/([\w-]+)/.exec(url.pathname)?.[1];
  const id = url.hostname === "youtu.be" ? url.pathname.slice(1) : (path ?? url.searchParams.get("v"));
  if (!id) throw new Error(`Not a YouTube video link: ${link}`);
  return id;
}

/** Where a tutor's own page is. */
export const tutorHref = (tutor: Pick<RosterTutor, "slug">) => "/tutors/" + tutor.slug;

/**
 * "Ms Suhada" → "ms-suhada", as tavis.live's profile links have it. It is also how the timetable's free-text names
 * meet the profiles: "Ms. Suhada" and " ms suhada" are one tutor. A name with no letter or digit slugs to "".
 */
export const slugOf = (name: string) =>
  name
    .replace(/\./g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

const inWeekOrder = (a: Lesson, b: Lesson) => a.day - b.day || minutes(a.slot.start) - minutes(b.slot.start) || a.form - b.form;

/** Every tutor on a profile or the timetable: the profiles in their own order, then any tutor only the timetable names. */
export function roster(timetable: Timetable, profiles: readonly Tutor[] = tuitionPage.tutors.list): RosterTutor[] {
  const taught = new Map<string, Lesson[]>();
  for (const form of forms) {
    timetable.weeks[form].forEach((day, i) => {
      for (const slot of day) {
        // A class whose tutor field has no name in it ("-", "?") stays on the timetable but gives no one a page.
        const slug = slugOf(slot.tutor);
        if (!slug) continue;
        taught.set(slug, [...(taught.get(slug) ?? []), { form, day: i, slot: { ...slot, subject: subjectName(slot.subject) } }]);
      }
    });
  }
  for (const lessons of taught.values()) lessons.sort(inWeekOrder);

  const profiled = profiles.map((profile): RosterTutor => {
    const lessons = taught.get(slugOf(profile.name)) ?? [];
    const [first, ...rest] = unique([...profile.subjects, ...lessons.map((l) => l.slot.subject)].map(subjectName));
    return {
      name: profile.name,
      slug: slugOf(profile.name),
      subjects: [first ?? subjectName(profile.subjects[0]), ...rest],
      credential: profile.credential,
      intro: profile.intro,
      video: profile.video && youtubeId(profile.video),
      portrait: { src: profile.src, w: profile.w, h: profile.h },
      lessons,
    };
  });

  const known = new Set(profiles.map((p) => slugOf(p.name)));
  const unprofiled = [...taught].flatMap(([slug, lessons]): RosterTutor[] => {
    const [lead] = lessons;
    if (known.has(slug) || !lead) return [];
    const [first, ...rest] = unique(lessons.map((l) => l.slot.subject));
    return [{ name: lead.slot.tutor.trim(), slug, subjects: [first ?? lead.slot.subject, ...rest], portrait: null, lessons }];
  });

  return [...profiled, ...unprofiled];
}

export function teaches(tutor: RosterTutor, { form, subject }: Filter) {
  if (form === null) return subject === null || tutor.subjects.includes(subject);
  return tutor.lessons.some((l) => l.form === form && (subject === null || l.slot.subject === subject));
}

/** The lessons a card lists under a filter: the chosen form's, or all of them. */
export const lessonsIn = (tutor: RosterTutor, form: Form | null) => (form === null ? tutor.lessons : tutor.lessons.filter((l) => l.form === form));

/** The subjects worth a chip once `form` is chosen: each one some tutor would be shown for, in timetable order. */
export function subjectsOn(tutors: readonly RosterTutor[], timetable: Timetable, form: Form | null): string[] {
  const order = unique([...forms.flatMap((f) => timetable.weeks[f].flat().map((slot) => subjectName(slot.subject))), ...tutors.flatMap((t) => t.subjects)]);
  return order.filter((subject) => tutors.some((t) => teaches(t, { form, subject })));
}

/** A tutor's lessons as a Monday-to-Friday week of slots, each day in time order: the shape `nextClass` reads. */
export const weekOf = (lessons: readonly Lesson[]): Slot[][] => [0, 1, 2, 3, 4].map((day) => lessons.filter((l) => l.day === day).map((l) => l.slot));

/** Other tutors to suggest from a tutor's page: those who share a subject with them first, then the rest, in roster order. */
export function relatedTutors(tutors: readonly RosterTutor[], tutor: RosterTutor, count: number): RosterTutor[] {
  const others = tutors.filter((t) => t.slug !== tutor.slug);
  const shares = (t: RosterTutor) => t.subjects.some((s) => tutor.subjects.includes(s));
  return [...others.filter(shares), ...others.filter((t) => !shares(t))].slice(0, count);
}

/** What a tutor's page says about itself to search engines and link previews. */
export function tutorMeta(tutor: RosterTutor) {
  const subjects = tutor.subjects.join(", ");
  return {
    title: tutor.name + " · " + subjects + " — Tavis",
    description: tutor.intro ?? `${tutor.name} teaches ${subjects} in Tavis’s live online classes.`,
  };
}
