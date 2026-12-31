/** Checks shared by the two kinds of stored subjects: the chosen ones and the catalogue. */
import type { Semester, Subject } from "../lib/api/subjects";
import { isListOf, isRecord, isString, isWholeNumber } from "../lib/storage/checks";

/** What a chosen subject and a subject of the catalogue have in common. */
type SubjectBasics = Pick<Subject, "name" | "credits" | "years">;

export function isSemester(value: unknown): value is Semester {
  return value === "first" || value === "second" || value === "fullYear";
}

export function hasSubjectBasics(value: unknown): value is Record<string, unknown> & SubjectBasics {
  return (
    isRecord(value) &&
    isString(value.name) &&
    isWholeNumber(value.credits) &&
    isListOf(value.years, isWholeNumber)
  );
}
