import type { ComponentType } from "react";

type Load = () => Promise<ComponentType<never>>;

/** Each island's component, loaded only when a page wakes one. The names are what `slot` puts in the page. */
export const registry = {
  "avatar-stage": () => import("@/components/avatar-stage").then((m) => m.AvatarStage),
  "contact-form": () => import("@/components/contact-form").then((m) => m.ContactForm),
  lesson: () => import("@/components/v2/lesson").then((m) => m.Lesson),
  "timetable-grid": () => import("@/components/timetable-grid").then((m) => m.TimetableGrid),
  tonight: () => import("@/components/v2/tonight").then((m) => m.Tonight),
  "tutor-grid": () => import("@/components/tutor-grid").then((m) => m.TutorGrid),
  "tutor-status": () => import("@/components/tutor-live").then((m) => m.Status),
  "tutor-video": () => import("@/components/tutor-live").then((m) => m.VideoPreview),
  "tutor-week": () => import("@/components/tutor-live").then((m) => m.Week),
} satisfies Record<string, Load>;

export type IslandName = keyof typeof registry;

export const loadRoot = () => import("./root").then((m) => m.IslandRoot);
