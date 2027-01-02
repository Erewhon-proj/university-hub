import type { ExamCalendar, ExamDate } from "../lib/api/exams";
import { gravity, mechanics } from "./sampleSubjects";

/** An invented exam date: a morning of the first session, unless told otherwise. */
export function makeExamDate(changes: Partial<ExamDate> = {}): ExamDate {
  return {
    day: "2027-01-18",
    startTime: "09:00:00",
    place: "Aula 1",
    session: "first",
    teacher: "Ada Prova",
    ...changes,
  };
}

/** Invented exams: one subject of the sample catalogue has two dates, one has a later one. */
export const sampleCalendar: ExamCalendar = {
  academicYear: "2026/2027",
  collectedAt: "2026-12-30T08:00:00Z",
  subjects: [
    {
      code: gravity.code,
      name: gravity.name,
      years: gravity.years,
      dates: [makeExamDate({ day: "2027-02-01" })],
    },
    {
      code: mechanics.code,
      name: mechanics.name,
      years: mechanics.years,
      dates: [makeExamDate(), makeExamDate({ day: "2027-02-08" })],
    },
  ],
};
