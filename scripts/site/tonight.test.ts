import assert from "node:assert/strict";
import test from "node:test";
import { timetable, weekByForm } from "../../src/lib/pages.ts";
import { isClosed, malaysiaNow, nextClass } from "../../src/lib/tonight.ts";

const form5 = weekByForm[5];
/** A time in Kuala Lumpur, "2027-03-08T20:30". */
const at = (local: string) => malaysiaNow(new Date(`${local}:00+08:00`));

test("the clock reads the weekday, minute and date in Kuala Lumpur", () => {
  const now = malaysiaNow(new Date("2027-01-03T17:00:00Z"));
  assert.deepEqual([now.day, now.minute], [0, 60]);
  assert.ok(isClosed(["2027-01-04"], now));
});

test("a class runs on an ordinary evening", () => {
  assert.equal(nextClass(form5, at("2027-03-01T20:30"), timetable.closed)?.kind, "live");
  assert.equal(nextClass(form5, at("2027-03-01T17:00"), timetable.closed)?.kind, "today");
});

test("no class is live or tonight on a public holiday", () => {
  for (const time of ["17:00", "20:30"]) assert.equal(nextClass(form5, at(`2027-05-17T${time}`), timetable.closed)?.kind, "later");
  // Aidiladha on Monday, so Tuesday's class is next.
  assert.equal(nextClass(form5, at("2027-05-17T20:30"), timetable.closed)?.day, 1);
});

test("a whole week of holidays leads to the Monday after", () => {
  assert.deepEqual(nextClass(form5, at("2027-03-08T20:30"), timetable.closed), { kind: "later", day: 0, slot: form5[0]?.[0] });
});

test("the same date a year on is an ordinary day", () => {
  // 17 May 2027 is a Monday holiday; 17 May 2032 is a Monday too.
  assert.equal(nextClass(form5, at("2032-05-17T20:30"), timetable.closed)?.kind, "live");
});

test("every transcribed holiday's full date matches its label and weekday", () => {
  timetable.holidays.forEach((day, weekday) => {
    for (const { date } of day) {
      const iso = timetable.closed.find((closed) => Number(closed.slice(8)) === Number(date.split(" ")[0]) && at(`${closed}T12:00`).day === weekday);
      assert.ok(iso, date);
    }
  });
});
