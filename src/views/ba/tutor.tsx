import { island } from "@/components/island";
import { TutorProfile } from "@/components/tutor-profile";
import { PageTimetable } from "@/islands/page-timetable";
import type { Timetable } from "@/lib/pages";

/** One tutor's page, with the timetable EmDash held when the site was built. */
export default function TutorView({ path, timetable, slug }: { path: string; timetable: Timetable; slug: string }) {
  const Page = island(() => <TutorProfile slug={slug} />);
  return (
    <PageTimetable timetable={timetable}>
      <Page path={path} />
    </PageTimetable>
  );
}
