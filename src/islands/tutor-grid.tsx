import { TutorGrid as Component } from "@/components/tutor-grid";
import { slot } from "./slot";

/** The tutors, filtered by form and subject. */
export const TutorGrid = slot("tutor-grid", Component, "near");
