/* Malaysia keeps UTC+8 all year, so shifted UTC fields read as Malaysian wall-clock time. */
const MYT = 8 * 3_600_000;
const two = (n: number) => String(n).padStart(2, "0");

/** "DD/MM/YYYY, 6:00 PM" for the next start after `now`, in Malaysian time, of a class held every week on `weekday`
    (Sunday is 0) at `minute` of the day. */
export function nextClassDate(now: number, weekday: number, minute: number) {
  const wall = new Date(now + MYT);
  const day = new Date(Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()));
  day.setUTCDate(day.getUTCDate() + ((weekday - wall.getUTCDay() + 7) % 7));
  if (day.getTime() + minute * 60_000 <= wall.getTime()) day.setUTCDate(day.getUTCDate() + 7);
  const hour = Math.floor(minute / 60);
  const time = `${hour % 12 || 12}:${two(minute % 60)} ${hour < 12 ? "AM" : "PM"}`;
  return `${two(day.getUTCDate())}/${two(day.getUTCMonth() + 1)}/${day.getUTCFullYear()}, ${time}`;
}
