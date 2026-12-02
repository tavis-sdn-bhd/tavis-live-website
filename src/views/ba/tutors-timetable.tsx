import { TimetableContext } from "@/components/timetable-grid";
import type { Timetable } from "@/lib/pages";
import TutorsPage from "./tutors";

/** The tutors page with the timetable EmDash holds, which its Astro route reads when the site is built, so each tutor's classes are the published ones. */
export default function TutorsWithTimetable({ path, timetable }: { path: string; timetable: Timetable }) {
  return (
    <TimetableContext value={timetable}>
      <TutorsPage path={path} />
    </TimetableContext>
  );
}
