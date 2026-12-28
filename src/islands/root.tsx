import { useContext, type ReactNode } from "react";
import { MotionProvider } from "@/components/motion";
import { TimetableContext } from "@/components/timetable-grid";
import type { Timetable } from "@/lib/pages";
import { PathnameContext } from "@/lib/pathname";

/** What every island stands in, the same when the page is built and when the browser wakes it: the path being viewed,
    the timetable the page was built with (the transcribed one where it has none), and the site's motion settings. */
export function IslandRoot({ path, timetable, children }: { path: string; timetable?: Timetable; children: ReactNode }) {
  const fallback = useContext(TimetableContext);
  return (
    <TimetableContext value={timetable ?? fallback}>
      <PathnameContext value={path}>
        <MotionProvider>{children}</MotionProvider>
      </PathnameContext>
    </TimetableContext>
  );
}
