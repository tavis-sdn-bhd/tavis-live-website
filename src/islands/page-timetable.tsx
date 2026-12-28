import type { ReactNode } from "react";
import { TimetableContext } from "@/components/timetable-grid";
import type { Timetable } from "@/lib/pages";

/** A page's content with the timetable EmDash held when the site was built. The page carries it once as JSON too, for
    the islands that draw from it (src/runtime/islands.ts). */
export function PageTimetable({ timetable, children }: { timetable: Timetable; children: ReactNode }) {
  return (
    <TimetableContext value={timetable}>
      {children}
      {/* "<" escaped, so no text from the CMS can close the script. */}
      <script type="application/json" id="timetable-data" dangerouslySetInnerHTML={{ __html: JSON.stringify(timetable).replaceAll("<", "\\u003c") }} />
    </TimetableContext>
  );
}
