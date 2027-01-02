import { createContext, use, useState, type ReactNode } from "react";

import type { Subject } from "../lib/api/subjects";
import type { KeyValueStore } from "../lib/storage/keyValueStore";
import { saveSubjectLists } from "../lib/storage/subjectStorage";
import { useUniversity } from "../university/UniversityContext";
import {
  addManualSubject,
  addSubject,
  addSubjects,
  listKey,
  removeSubject,
  setResult,
  subjectsOf,
  type ChosenSubject,
  type ManualSubject,
  type SubjectLists,
} from "./chosenSubjects";
import type { ExamResult } from "./results";
import type { SubjectOrigin } from "./subjectOrigin";

type SubjectsContextValue = {
  /** The key of the list of the current course, or `null` when no department is chosen. */
  currentKey: string | null;
  /** The subjects chosen for the current course. */
  subjects: ChosenSubject[];
  /** Adds a subject of the catalogue of the current course, or of the course of `origin`. */
  add: (subject: Subject, origin: SubjectOrigin | null) => void;
  /** Adds many subjects of the catalogue of the current course, in one change. */
  addAll: (subjects: Subject[]) => void;
  /** Adds a subject written by hand. */
  addManual: (subject: ManualSubject) => void;
  /** Removes a chosen subject by its id. */
  remove: (id: string) => void;
  /** Records how the exam of a chosen subject ended, or `null` to take the result away. */
  setResult: (id: string, result: ExamResult | null) => void;
  /** Where the subjects are stored, which also keeps the copy of the catalogue. */
  store: KeyValueStore;
};

// Without a provider, as in the tests of single components, no subject is chosen, changes are
// ignored and nothing is stored.
const SubjectsContext = createContext<SubjectsContextValue>({
  currentKey: null,
  subjects: [],
  add: () => {},
  addAll: () => {},
  addManual: () => {},
  remove: () => {},
  setResult: () => {},
  store: { getItem: async () => null, setItem: async () => {} },
});

type SubjectsProviderProps = {
  /** The lists read from the store at start. */
  initial: SubjectLists;
  store: KeyValueStore;
  children: ReactNode;
};

/** Shares the subjects of the current course with every screen and stores each change. */
export function SubjectsProvider({ initial, store, children }: SubjectsProviderProps) {
  const { university, department, course } = useUniversity();
  const [lists, setLists] = useState(initial);
  const currentKey =
    university && department && listKey(university.id, department.id, course?.id ?? null);

  function update(change: (lists: SubjectLists, key: string) => SubjectLists) {
    if (currentKey === null) {
      return;
    }
    const next = change(lists, currentKey);
    setLists(next);
    // A failed save is not shown: the change still applies until the app is closed.
    saveSubjectLists(store, next).catch(() => {});
  }

  return (
    <SubjectsContext
      value={{
        currentKey,
        subjects: currentKey === null ? [] : subjectsOf(lists, currentKey),
        add: (subject, origin) => update((all, key) => addSubject(all, key, subject, origin)),
        addAll: (subjects) => update((all, key) => addSubjects(all, key, subjects, null)),
        addManual: (subject) => update((all, key) => addManualSubject(all, key, subject)),
        remove: (id) => update((all, key) => removeSubject(all, key, id)),
        setResult: (id, result) => update((all, key) => setResult(all, key, id, result)),
        store,
      }}
    >
      {children}
    </SubjectsContext>
  );
}

/** The subjects of the current course and the functions that change them. */
export function useSubjects(): SubjectsContextValue {
  return use(SubjectsContext);
}
