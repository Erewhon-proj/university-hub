/** Where a subject taken from another degree course comes from. */
import type { DegreeCourse } from "../lib/api/universities";
import { isRecord, isString } from "../lib/storage/checks";
import { isLocalizedText } from "../university/parseUniversity";

/** What a subject keeps of its course, so its name can be shown without asking the backend. */
export type OriginCourse = Pick<DegreeCourse, "id" | "name" | "level">;

/** The place whose catalogue holds the subject. */
export type SubjectOrigin = {
  universityId: string;
  departmentId: string;
  course: OriginCourse;
  /** The main language of the university, for a name without a translation. */
  mainLanguage: string;
};

function isOriginCourse(value: unknown, mainLanguage: string): value is OriginCourse {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isLocalizedText(value.name, mainLanguage) &&
    (value.level === "bachelor" || value.level === "master")
  );
}

function isOrigin(value: unknown): value is SubjectOrigin {
  return (
    isRecord(value) &&
    isString(value.universityId) &&
    isString(value.departmentId) &&
    isString(value.mainLanguage) &&
    isOriginCourse(value.course, value.mainLanguage)
  );
}

/**
 * Reads an origin written as JSON, as in the address of a page. On the web anyone can write that
 * address, so a text that is not JSON gives `null` too.
 */
export function parseOriginText(text: string): SubjectOrigin | null {
  try {
    return parseOrigin(JSON.parse(text));
  } catch {
    return null;
  }
}

/** Reads an origin from outside the app. Anything that is not a whole origin gives `null`. */
export function parseOrigin(raw: unknown): SubjectOrigin | null {
  return isOrigin(raw) ? raw : null;
}
