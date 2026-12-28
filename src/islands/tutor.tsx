import { Status as LiveStatus, VideoPreview as LiveVideo, Week as LiveWeek } from "@/components/tutor-live";
import { minutes } from "@/lib/pages";
import type { Lesson } from "@/lib/tutors";
import { slot } from "./slot";

/** Only a class today can change what these draw. */
const today = ({ lessons }: { lessons: readonly Lesson[] }) => lessons.map(({ day, slot: { end } }) => [day, minutes(end)] as const);

export const Status = slot("tutor-status", LiveStatus, today);
export const Week = slot("tutor-week", LiveWeek, today);
export const VideoPreview = slot("tutor-video", LiveVideo, "touch");
