/**
 * The subjects the student has chosen, kept on the device only. Each degree course has its own
 * list, so changing course neither mixes nor loses them.
 */
import type { Semester, Subject } from "../lib/api/subjects";
import { isNullOr, isRecord, isString } from "../lib/storage/checks";
import { hasSubjectBasics, isSemester } from "./subjectChecks";

/**
 * A chosen subject. It is a copy, so a new catalogue without the subject does not change it.
 */
export type ChosenSubject = {
  /** Unique in its list: the code of the subject, or "manual-1", "manual-2" and so on. */
  id: string;
  /** The code on the university site, or `null` for a subject added by hand. */
  code: string | null;
  name: string;
  credits: number;
  /** The years of the course in which it is taught. Empty when the student did not say. */
  years: number[];
  semester: Semester | null;
};

/** What the student writes to add a subject by hand. */
export type ManualSubject = Omit<ChosenSubject, "id" | "code">;

/** The list of every course, by the key that `listKey` gives. */
export type SubjectLists = Record<string, ChosenSubject[]>;

const MANUAL_ID = /^manual-(\d+)$/;

/**
 * The key of the list of a course. A department without courses has a list too. The ids never
 * hold a "/", so two different places never share a key.
 */
export function listKey(
  universityId: string,
  departmentId: string,
  courseId: string | null,
): string {
  return `${universityId}/${departmentId}/${courseId ?? ""}`;
}

/** The subjects of one list, in the order in which they were added. */
export function subjectsOf(lists: SubjectLists, key: string): ChosenSubject[] {
  return lists[key] ?? [];
}

/** Whether a subject of the catalogue is among the chosen ones. */
export function isChosen(chosen: ChosenSubject[], { code }: Subject): boolean {
  return chosen.some((subject) => subject.code === code);
}

/** Adds a subject of the catalogue to a list, or removes it when it is already there. */
export function toggleSubject(lists: SubjectLists, key: string, subject: Subject): SubjectLists {
  const chosen = subjectsOf(lists, key);
  if (isChosen(chosen, subject)) {
    return removeSubject(lists, key, subject.code);
  }
  const { code, name, credits, years, semester } = subject;
  return { ...lists, [key]: [...chosen, { id: code, code, name, credits, years, semester }] };
}

/** Adds a subject written by hand. It stays apart from the catalogue, even with the same name. */
export function addManualSubject(
  lists: SubjectLists,
  key: string,
  subject: ManualSubject,
): SubjectLists {
  const chosen = subjectsOf(lists, key);
  const numbers = chosen.map(({ id }) => Number(MANUAL_ID.exec(id)?.[1] ?? 0));
  const id = `manual-${Math.max(0, ...numbers) + 1}`;
  return { ...lists, [key]: [...chosen, { ...subject, id, code: null }] };
}

export function removeSubject(lists: SubjectLists, key: string, id: string): SubjectLists {
  return { ...lists, [key]: subjectsOf(lists, key).filter((subject) => subject.id !== id) };
}

function isChosenSubject(value: unknown): value is ChosenSubject {
  return (
    hasSubjectBasics(value) &&
    isString(value.id) &&
    isNullOr(value.code, isString) &&
    isNullOr(value.semester, isSemester)
  );
}

/**
 * Reads the lists from stored data. An unreadable subject is left out and the others stay: the
 * student wrote them, so as many as possible are kept.
 */
export function parseSubjectLists(raw: unknown): SubjectLists {
  if (!isRecord(raw)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(raw).map(([key, list]) => [
      key,
      Array.isArray(list) ? list.filter(isChosenSubject) : [],
    ]),
  );
}
