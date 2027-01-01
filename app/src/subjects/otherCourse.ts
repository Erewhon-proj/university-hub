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

/** Finds the catalogue of a place. `ownKey` is the key of the list of the student's own course. */
export function catalogueOf(
  { university, department, course }: Place,
  ownKey: string,
): FoundCatalogue {
  if (course !== null && listKey(university.id, department.id, course.id) === ownKey) {
    return { kind: "own" };
  }
  // A university without a backend has no catalogue to ask for.
  if (course === null || university.backend === null) {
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
