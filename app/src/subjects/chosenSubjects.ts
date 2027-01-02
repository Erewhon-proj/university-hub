/**
 * The subjects the student has chosen, kept on the device only. Each degree course has its own
 * list, so changing course neither mixes nor loses them.
 */
import type { Semester, Subject } from "../lib/api/subjects";
import { isNullOr, isRecord, isString } from "../lib/storage/checks";
import { isExamResult, type ExamResult } from "./results";
import { hasSubjectBasics, isSemester } from "./subjectChecks";
import { parseOrigin, type SubjectOrigin } from "./subjectOrigin";

/**
 * A chosen subject. It is a copy, so a new catalogue without the subject does not change it.
 */
export type ChosenSubject = {
  /** Unique in its list: what `subjectId` gives, or "manual-1", "manual-2" and so on. */
  id: string;
  /** The code on the university site, or `null` for a subject added by hand. */
  code: string | null;
  name: string;
  credits: number;
  /** The years of the course in which it is taught. Empty when the student did not say. */
  years: number[];
  semester: Semester | null;
  /** The other course it was taken from, or `null` for the student's own and for one by hand. */
  origin: SubjectOrigin | null;
  /** How the exam ended, or `null` while it is still to be taken. */
  result: ExamResult | null;
};

/** What the student writes to add a subject by hand. */
export type ManualSubject = Omit<ChosenSubject, "id" | "code" | "origin" | "result">;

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

/**
 * The id that a subject of a catalogue has in the list with this key. Courses of one university
 * share some subjects, with the same code: they are one subject. Two universities can use the same
 * code for different subjects, so a code of another university comes after the id of that one.
 */
export function subjectId(key: string, code: string, origin: SubjectOrigin | null): string {
  return origin === null || key.startsWith(`${origin.universityId}/`)
    ? code
    : `${origin.universityId}/${code}`;
}

/**
 * Adds a subject of a catalogue to a list: the one of its course, or the one of `origin`. A
 * subject already there stays as it is, with its result.
 */
export function addSubject(
  lists: SubjectLists,
  key: string,
  subject: Subject,
  origin: SubjectOrigin | null,
): SubjectLists {
  const chosen = subjectsOf(lists, key);
  const id = subjectId(key, subject.code, origin);
  if (chosen.some((other) => other.id === id)) {
    return lists;
  }
  const { code, name, credits, years, semester } = subject;
  const added = { id, code, name, credits, years, semester, origin, result: null };
  return { ...lists, [key]: [...chosen, added] };
}

/** Adds many subjects of one catalogue to a list, as `addSubject` does for each. */
export function addSubjects(
  lists: SubjectLists,
  key: string,
  subjects: Subject[],
  origin: SubjectOrigin | null,
): SubjectLists {
  return subjects.reduce((all, subject) => addSubject(all, key, subject, origin), lists);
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
  return {
    ...lists,
    [key]: [...chosen, { ...subject, id, code: null, origin: null, result: null }],
  };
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

/** A stored subject whose origin and result were not checked yet. */
type StoredSubject = Omit<ChosenSubject, "origin" | "result"> & {
  origin?: unknown;
  result?: unknown;
};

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
 * taken, and one without a readable origin stays as a subject of the student's own course: the
 * first versions of the app stored neither.
 */
function parseSubjects(list: unknown[]): ChosenSubject[] {
  return list.filter(isStoredSubject).map((subject) => ({
    ...subject,
    origin: parseOrigin(subject.origin),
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
