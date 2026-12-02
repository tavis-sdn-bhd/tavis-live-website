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
const subjectName = (name: string) => spellings[name] ?? name;

/** A name as the timetable and the profiles can both spell it: "Ms. Suhada" and " ms suhada" are one tutor. */
const key = (name: string) => name.replace(/\./g, "").trim().replace(/\s+/g, " ").toLowerCase();

/** "Ms Suhada" → "ms-suhada", as tavis.live's profile links have it. */
export const slugOf = (name: string) => key(name).replace(/[^a-z0-9]+/g, "-");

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
        const lessons = taught.get(key(slot.tutor)) ?? [];
        taught.set(key(slot.tutor), [...lessons, { form, day: i, slot: { ...slot, subject: subjectName(slot.subject) } }]);
      }
    });
  }
  for (const lessons of taught.values()) lessons.sort(inWeekOrder);

  const profiled = profiles.map((profile): RosterTutor => {
    const lessons = taught.get(key(profile.name)) ?? [];
    const [first, ...rest] = unique([...profile.subjects, ...lessons.map((l) => l.slot.subject)].map(subjectName));
    return {
      name: profile.name,
      slug: slugOf(profile.name),
      subjects: [first ?? subjectName(profile.subjects[0]), ...rest],
      credential: profile.credential,
      portrait: { src: profile.src, w: profile.w, h: profile.h },
      lessons,
    };
  });

  const known = new Set(profiles.map((p) => key(p.name)));
  const unprofiled = [...taught].flatMap(([name, lessons]): RosterTutor[] => {
    const [lead] = lessons;
    if (known.has(name) || !lead) return [];
    const [first, ...rest] = unique(lessons.map((l) => l.slot.subject));
    return [{ name: lead.slot.tutor, slug: slugOf(lead.slot.tutor), subjects: [first ?? lead.slot.subject, ...rest], portrait: null, lessons }];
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
