import { parseCatalogueCopy, type CatalogueCopy } from "../../subjects/catalogue";
import { parseSubjectLists, type SubjectLists } from "../../subjects/chosenSubjects";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/** The key of the subjects chosen by the student. They exist nowhere else. */
export const SUBJECTS_KEY = "hub.subjects";

/**
 * The key of the last catalogue received, apart from the chosen subjects: it is replaced at every
 * answer of the backend, and a broken one must never touch them.
 */
export const CATALOGUE_KEY = "hub.subjectCatalogue";

/** Reads the chosen subjects of every course. Nothing stored, or nothing readable, gives none. */
export function loadSubjectLists(store: KeyValueStore): Promise<SubjectLists> {
  return loadStoredJson(store, SUBJECTS_KEY, parseSubjectLists, {});
}

/** Writes the chosen subjects of every course. */
export function saveSubjectLists(store: KeyValueStore, lists: SubjectLists): Promise<void> {
  return saveStoredJson(store, SUBJECTS_KEY, lists);
}

/** Reads the copy of the catalogue. Nothing stored, or nothing readable, gives `null`. */
export function loadCatalogueCopy(store: KeyValueStore): Promise<CatalogueCopy | null> {
  return loadStoredJson(store, CATALOGUE_KEY, parseCatalogueCopy, null);
}

/** Writes the copy of the catalogue, in place of the one before, also of another course. */
export function saveCatalogueCopy(store: KeyValueStore, copy: CatalogueCopy): Promise<void> {
  return saveStoredJson(store, CATALOGUE_KEY, copy);
}
