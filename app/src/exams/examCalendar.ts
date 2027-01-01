/** Reads the exam calendar of a course from its copy on the device. */
import type { ExamCalendar, ExamDate, ExamSession, SubjectExams } from "../lib/api/exams";
import { isListOf, isNullOr, isRecord, isString, isWholeNumber } from "../lib/storage/checks";

function isSession(value: unknown): value is ExamSession {
  return value === "first" || value === "second" || value === "third" || value === "special";
}

function isExamDate(value: unknown): value is ExamDate {
  return (
    isRecord(value) &&
    isString(value.day) &&
    isNullOr(value.startTime, isString) &&
    isNullOr(value.place, isString) &&
    isSession(value.session) &&
    isString(value.teacher)
  );
}

function isSubjectExams(value: unknown): value is SubjectExams {
  return (
    isRecord(value) &&
    isString(value.code) &&
    isString(value.name) &&
    isListOf(value.years, isWholeNumber) &&
    isListOf(value.dates, isExamDate)
  );
}

function isExamCalendar(value: unknown): value is ExamCalendar {
  return (
    isRecord(value) &&
    isString(value.academicYear) &&
    isString(value.collectedAt) &&
    isListOf(value.subjects, isSubjectExams)
  );
}

/** Reads a copy from stored data. A broken one gives `null`: the backend is just asked again. */
export function parseExamCalendar(raw: unknown): ExamCalendar | null {
  return isExamCalendar(raw) ? raw : null;
}
