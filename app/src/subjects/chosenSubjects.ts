/**
 * The subjects the student has chosen, kept on the device only. Each degree course has its own
 * list, so changing course neither mixes nor loses them.
 */
import type { Semester, Subject } from "../lib/api/subjects";
import { isNullOr, isRecord, isString } from "../lib/storage/checks";
import { isExamResult, type ExamResult } from "./results";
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
  /** How the exam ended, or `null` while it is still to be taken. */
  result: ExamResult | null;
};

/** What the student writes to add a subject by hand. */
export type ManualSubject = Omit<ChosenSubject, "id" | "code" | "result">;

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

/** The chosen subject that comes from a subject of the catalogue, if it was chosen. */
export function findChosen(chosen: ChosenSubject[], { code }: Subject): ChosenSubject | undefined {
  return chosen.find((subject) => subject.code === code);
}

/** Adds a subject of the catalogue to a list. One already there stays as it is, with its result. */
export function addSubject(lists: SubjectLists, key: string, subject: Subject): SubjectLists {
  const chosen = subjectsOf(lists, key);
  if (findChosen(chosen, subject)) {
    return lists;
  }
  const { code, name, credits, years, semester } = subject;
  const added = { id: code, code, name, credits, years, semester, result: null };
  return { ...lists, [key]: [...chosen, added] };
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
  return { ...lists, [key]: [...chosen, { ...subject, id, code: null, result: null }] };
}

export function removeSubject(lists: SubjectLists, key: string, id: string): SubjectLists {
  return { ...lists, [key]: subjectsOf(lists, key).filter((subject) => subject.id !== id) };
}

/** Records how the exam of a subject ended. `null` brings it back to an exam still to be taken. */
export function setResult(
  lists: SubjectLists,
  key: string,
  id: string,
  result: ExamResult | null,
): SubjectLists {
  return {
    ...lists,
    [key]: subjectsOf(lists, key).map((subject) =>
      subject.id === id ? { ...subject, result } : subject,
    ),
  };
}

/** A stored subject whose result was not checked yet. */
type StoredSubject = Omit<ChosenSubject, "result"> & { result?: unknown };

function isStoredSubject(value: unknown): value is StoredSubject {
  return (
    hasSubjectBasics(value) &&
    isString(value.id) &&
    isNullOr(value.code, isString) &&
    isNullOr(value.semester, isSemester)
  );
}

/**
 * Reads the subjects of a list. One without a readable result stays, with its exam still to be
 * taken: the first versions of the app stored no result.
 */
function parseSubjects(list: unknown[]): ChosenSubject[] {
  return list.filter(isStoredSubject).map((subject) => ({
    ...subject,
    result: isExamResult(subject.result) ? subject.result : null,
  }));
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
    Object.entries(raw).map(([key, list]) => [key, Array.isArray(list) ? parseSubjects(list) : []]),
  );
}
