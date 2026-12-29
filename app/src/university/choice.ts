/**
 * The rules of the choice of where the student studies: university, department and, when the
 * department has some, degree course.
 */
import type { Department, DegreeCourse, University } from "../lib/api/universities";
import type { Language, Settings } from "../settings/settings";
import { localizedText } from "./localizedText";

/** The parts of the choice, in the order in which they are asked. */
export type ChoiceStep = "university" | "department" | "course";

/** The part of the choice inside a university, as stored in the settings. */
type StoredChoice = Pick<Settings, "departmentId" | "degreeCourseId">;

/** The chosen department, or `null` when none is chosen or the university no longer has it. */
export function chosenDepartment(
  university: University,
  { departmentId }: StoredChoice,
): Department | null {
  return university.departments.find(({ id }) => id === departmentId) ?? null;
}

/** The chosen course, or `null` when none is chosen or the department no longer has it. */
export function chosenCourse(
  department: Department,
  { degreeCourseId }: StoredChoice,
): DegreeCourse | null {
  return department.degreeCourses.find(({ id }) => id === degreeCourseId) ?? null;
}

/** Whether the choice needs a course too: only when the department has some. */
export function needsCourse(department: Department): boolean {
  return department.degreeCourses.length > 0;
}

/**
 * The first part of the choice that is still to be made, or `null` when it is complete.
 * The stored ids are compared with the data, so a department or a course removed from the index
 * is asked again. A stored course of a department without courses is ignored.
 */
export function missingStep(
  university: University,
  choice: StoredChoice,
): Exclude<ChoiceStep, "university"> | null {
  const department = chosenDepartment(university, choice);
  if (department === null) {
    return "department";
  }
  if (needsCourse(department) && chosenCourse(department, choice) === null) {
    return "course";
  }
  return null;
}

/** What tells apart two courses with the same name, for example "triennale, L-31". */
export function courseDetail(
  course: DegreeCourse,
  levelNames: Record<DegreeCourse["level"], string>,
): string {
  return `${levelNames[course.level]}, ${course.id.toUpperCase()}`;
}

/**
 * The name of a course with its level and its code, for example "Informatica, triennale, L-31".
 * The name alone is not enough: a bachelor and a master course can share it.
 */
export function courseLabel(
  course: DegreeCourse,
  levelNames: Record<DegreeCourse["level"], string>,
  language: Language,
  mainLanguage: string,
): string {
  const name = localizedText(course.name, language, mainLanguage);
  return `${name}, ${courseDetail(course, levelNames)}`;
}
