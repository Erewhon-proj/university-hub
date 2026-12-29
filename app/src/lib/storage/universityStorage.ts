import { parseUniversity } from "../../university/parseUniversity";
import type { University } from "../api/universities";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/**
 * The key of the copy of the chosen university, apart from the settings: it is replaced at every
 * answer of the backend, while the settings change only when the user changes them.
 */
export const UNIVERSITY_KEY = "hub.university";

/** Reads the copy from the store. Nothing stored, or nothing readable, gives `null`. */
export function loadStoredUniversity(store: KeyValueStore): Promise<University | null> {
  return loadStoredJson(store, UNIVERSITY_KEY, parseUniversity, null);
}

/** Writes the copy to the store, in place of the one before. */
export function saveUniversity(store: KeyValueStore, university: University): Promise<void> {
  return saveStoredJson(store, UNIVERSITY_KEY, university);
}
