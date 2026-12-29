/**
 * Checks the copy of a university kept on the device. The copy may come from another version of
 * the app, so every field is checked before a screen uses it.
 */
import type {
  Department,
  DegreeCourse,
  InfoSheet,
  StudentOffice,
  University,
} from "../lib/api/universities";
import type { LocalizedText } from "./localizedText";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNullOr<T>(value: unknown, check: (value: unknown) => value is T): value is T | null {
  return value === null || check(value);
}

function isListOf<T>(value: unknown, check: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(check);
}

/** A text by language that has at least the main language of the university. */
function isLocalizedText(value: unknown, mainLanguage: string): value is LocalizedText {
  return (
    isRecord(value) && Object.values(value).every(isString) && value[mainLanguage] !== undefined
  );
}

function isStudentOffice(value: unknown, mainLanguage: string): value is StudentOffice {
  return (
    isRecord(value) &&
    isListOf(value.phones, isString) &&
    isNullOr(value.email, isString) &&
    isNullOr(value.openingHours, (hours) => isLocalizedText(hours, mainLanguage))
  );
}

function isInfoSheet(value: unknown, mainLanguage: string): value is InfoSheet {
  return (
    isRecord(value) &&
    isString(value.address) &&
    isString(value.website) &&
    isNullOr(value.studentOffice, (office) => isStudentOffice(office, mainLanguage))
  );
}

function isDegreeCourse(value: unknown, mainLanguage: string): value is DegreeCourse {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isLocalizedText(value.name, mainLanguage) &&
    (value.level === "bachelor" || value.level === "master") &&
    isString(value.website)
  );
}

function isDepartment(value: unknown, mainLanguage: string): value is Department {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isLocalizedText(value.name, mainLanguage) &&
    isString(value.shortName) &&
    isInfoSheet(value.info, mainLanguage) &&
    isListOf(value.degreeCourses, (course) => isDegreeCourse(course, mainLanguage))
  );
}

function isUniversity(value: unknown): value is University {
  if (!isRecord(value) || !isString(value.language)) {
    return false;
  }
  const mainLanguage = value.language;
  return (
    isString(value.id) &&
    isLocalizedText(value.name, mainLanguage) &&
    isString(value.shortName) &&
    isString(value.city) &&
    isRecord(value.accent) &&
    isString(value.accent.light) &&
    isString(value.accent.dark) &&
    isNullOr(value.backend, isString) &&
    isInfoSheet(value.info, mainLanguage) &&
    isListOf(value.departments, (department) => isDepartment(department, mainLanguage))
  );
}

/**
 * Reads a university from stored data. Anything that is not a whole university gives `null`, as
 * if nothing were stored: the app then asks the backend again.
 */
export function parseUniversity(raw: unknown): University | null {
  return isUniversity(raw) ? raw : null;
}
