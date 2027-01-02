/** The search of a subject in another degree course: where it starts and what a choice leads to. */
import type { Department, University } from "../lib/api/universities";
import { needsCourse, type Place } from "../university/choice";
import type { ChoiceDraft } from "../university/draft";
import { listKey } from "./chosenSubjects";
import type { SubjectOrigin } from "./subjectOrigin";

/**
 * The first question: the course, inside the student's own department, because most electives are
 * there. A department without courses has none to ask, so it is the department.
 */
export function firstQuestion(university: University, department: Department): ChoiceDraft {
  return needsCourse(department)
    ? { step: "course", university, department }
    : { step: "department", university };
}

/** The catalogue of a chosen place: the student's own, the one of another course, or none. */
export type FoundCatalogue =
  { kind: "own" } | { kind: "other"; origin: SubjectOrigin } | { kind: "none" };

/**
 * Finds the catalogue of a place. `own` is the student's university, and the key of the list of
 * their course. Only the backend of that university is asked, and a request names just the
 * course: another university can use the same id for a different course, so it has no catalogue.
 */
export function catalogueOf(
  { university, department, course }: Place,
  own: { universityId: string; key: string },
): FoundCatalogue {
  if (course !== null && listKey(university.id, department.id, course.id) === own.key) {
    return { kind: "own" };
  }
  const isAskable = university.backend !== null && university.id === own.universityId;
  if (course === null || !isAskable) {
    return { kind: "none" };
  }
  const { id, name, level } = course;
  return {
    kind: "other",
    origin: {
      universityId: university.id,
      departmentId: department.id,
      course: { id, name, level },
      mainLanguage: university.language,
    },
  };
}
