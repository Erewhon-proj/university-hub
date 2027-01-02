/**
 * The catalogue of a degree course: how it is searched and divided by year, how its copy on the
 * device is read, and which one is shown while the backend is asked for the current one.
 */
import type { Subject, SubjectCatalogue } from "../lib/api/subjects";
import { isListOf, isRecord, isString } from "../lib/storage/checks";
import { hasSubjectBasics, isSemester } from "./subjectChecks";

/** The accents that `normalize("NFD")` splits from their letters. */
const ACCENTS = /[\u0300-\u036f]/g;

function searchable(text: string): string {
  return text.normalize("NFD").replace(ACCENTS, "").toLowerCase().trim();
}

/** The subjects whose name holds the text, whatever its accents and capital letters. */
export function searchSubjects(subjects: Subject[], text: string): Subject[] {
  const wanted = searchable(text);
  return subjects.filter(({ name }) => searchable(name).includes(wanted));
}

export type YearOfSubjects = { year: number; subjects: Subject[] };

/** The subjects under each year of the course. An optional one can be under more than one. */
export function subjectsByYear(subjects: Subject[]): YearOfSubjects[] {
  const years = [...new Set(subjects.flatMap((subject) => subject.years))].sort((a, b) => a - b);
  return years.map((year) => ({
    year,
    subjects: subjects.filter((subject) => subject.years.includes(year)),
  }));
}

/** The day of a date of the backend, on the clock of the device, for example "30/12/2026". */
export function shortDate(isoDate: string): string {
  const date = new Date(isoDate);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

/** The last catalogue received, with the key of the list it belongs to. */
export type CatalogueCopy = { key: string; catalogue: SubjectCatalogue };

function isSubject(value: unknown): value is Subject {
  return hasSubjectBasics(value) && isString(value.code) && isSemester(value.semester);
}

function isCatalogue(value: unknown): value is SubjectCatalogue {
  return (
    isRecord(value) &&
    isString(value.academicYear) &&
    isString(value.collectedAt) &&
    isListOf(value.subjects, isSubject)
  );
}

/** Reads the copy from stored data. Unlike the chosen subjects, a broken one is just asked again. */
export function parseCatalogueCopy(raw: unknown): CatalogueCopy | null {
  return isRecord(raw) && isString(raw.key) && isCatalogue(raw.catalogue)
    ? { key: raw.key, catalogue: raw.catalogue }
    : null;
}

export type CatalogueState = {
  /** What is shown: the answer of the backend, or the copy until it comes. */
  catalogue: SubjectCatalogue | null;
  /**
   * `loading` while the backend is asked, `failed` when it did not answer, `notServed` when it
   * answered that it has no catalogue for the course.
   */
  status: "loading" | "current" | "failed" | "notServed";
};

export type CatalogueEvent =
  /** The page opened, or its course changed: nothing of before is kept. */
  | { type: "opened" }
  /** The backend is asked again: what is shown stays. */
  | { type: "retried" }
  | { type: "copyRead"; catalogue: SubjectCatalogue }
  | { type: "answered"; catalogue: SubjectCatalogue }
  | { type: "failed" }
  | { type: "notServed" };

export const INITIAL_CATALOGUE: CatalogueState = { catalogue: null, status: "loading" };

export function nextCatalogue(state: CatalogueState, event: CatalogueEvent): CatalogueState {
  switch (event.type) {
    case "opened":
      return INITIAL_CATALOGUE;
    case "retried":
      return { ...state, status: "loading" };
    case "copyRead":
      // The backend can answer before the device has read its copy, which is then older.
      return state.status === "current" ? state : { ...state, catalogue: event.catalogue };
    case "answered":
      return { catalogue: event.catalogue, status: "current" };
    case "failed":
    case "notServed":
      return { ...state, status: event.type };
  }
}
