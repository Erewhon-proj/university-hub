import { makeExamDate, sampleCalendar } from "../testing/sampleExams";
import { parseExamCalendar } from "./examCalendar";

/** The sample calendar with one field of its first date changed. */
function withDate(changes: Record<string, unknown>): unknown {
  const [first, ...others] = sampleCalendar.subjects;
  const dates = [{ ...makeExamDate(), ...changes }];
  return { ...sampleCalendar, subjects: [{ ...first, dates }, ...others] };
}

/** The sample calendar with one field of its first subject changed. */
function withSubject(changes: Record<string, unknown>): unknown {
  const [first, ...others] = sampleCalendar.subjects;
  return { ...sampleCalendar, subjects: [{ ...first, ...changes }, ...others] };
}

describe("parseExamCalendar", () => {
  it.each([
    { name: "a whole calendar", stored: sampleCalendar },
    { name: "a date without time and place", stored: withDate({ startTime: null, place: null }) },
    { name: "a date of the special session", stored: withDate({ session: "special" }) },
  ])("reads back $name", ({ stored }) => {
    // act
    const read = parseExamCalendar(JSON.parse(JSON.stringify(stored)));

    // assert
    expect(read).toEqual(stored);
  });

  it.each([
    { name: "nothing", stored: null },
    { name: "no academic year", stored: { ...sampleCalendar, academicYear: 2026 } },
    { name: "no moment", stored: { ...sampleCalendar, collectedAt: null } },
    { name: "no subjects", stored: { ...sampleCalendar, subjects: undefined } },
    { name: "a subject that is not one", stored: { ...sampleCalendar, subjects: ["1001"] } },
    { name: "a subject without a code", stored: withSubject({ code: null }) },
    { name: "a subject without a name", stored: withSubject({ name: null }) },
    { name: "a subject without years", stored: withSubject({ years: null }) },
    { name: "a subject without dates", stored: withSubject({ dates: null }) },
    { name: "a date that is not one", stored: withSubject({ dates: ["2027-01-18"] }) },
    { name: "a date without a day", stored: withDate({ day: null }) },
    { name: "a wrong time", stored: withDate({ startTime: 9 }) },
    { name: "a wrong place", stored: withDate({ place: 1 }) },
    { name: "an unknown session", stored: withDate({ session: "fourth" }) },
    { name: "a date without a teacher", stored: withDate({ teacher: null }) },
  ])("gives nothing for $name", ({ stored }) => {
    // act
    const read = parseExamCalendar(stored);

    // assert
    expect(read).toBeNull();
  });
});
