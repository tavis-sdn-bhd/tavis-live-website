import { TimetableGrid as Component } from "@/components/timetable-grid";
import { slot } from "./slot";

/** The timetable, a form at a time. */
export const TimetableGrid = slot("timetable-grid", Component, "near");
