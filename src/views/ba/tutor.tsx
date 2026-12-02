import { MotionProvider } from "@/components/motion";
import { TimetableContext } from "@/components/timetable-grid";
import { TutorProfile } from "@/components/tutor-profile";
import type { Timetable } from "@/lib/pages";
import { PathnameContext } from "@/lib/pathname";

/** One tutor's page as an Astro island, with the timetable EmDash held when the site was built. */
export default function TutorView({ path, timetable, slug }: { path: string; timetable: Timetable; slug: string }) {
  return (
    <TimetableContext value={timetable}>
      <PathnameContext value={path}>
        <MotionProvider>
          <TutorProfile slug={slug} />
        </MotionProvider>
      </PathnameContext>
    </TimetableContext>
  );
}
