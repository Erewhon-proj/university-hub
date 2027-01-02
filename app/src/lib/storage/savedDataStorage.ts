import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/** The lists of a department that are kept on the device, to be shown when the backend is down. */
export type SavedKind = "services" | "channels";

/** The last answer of the backend, and when it came, as an ISO 8601 time. */
export type SavedData<T> = { savedAt: string; data: T };

/** Each university and department has its own copy: ids can repeat across universities. */
export function savedDataKey(kind: SavedKind, universityId: string, departmentId: string): string {
  return `hub.saved.${kind}.${universityId}.${departmentId}`;
}

/** Reads a stored copy: a time and some data, anything else is none. */
export function parseSavedData(raw: unknown): SavedData<unknown> | null {
  if (typeof raw !== "object" || raw === null || !("savedAt" in raw) || !("data" in raw)) {
    return null;
  }
  const { savedAt, data } = raw;
  return typeof savedAt === "string" ? { savedAt, data } : null;
}

/**
 * Reads the copy kept under `key`. It is what the backend sent, written by `saveData`, so its data
 * is taken to have the type it had then.
 */
export async function loadSavedData<T>(
  store: KeyValueStore,
  key: string,
): Promise<SavedData<T> | null> {
  const saved = await loadStoredJson(store, key, parseSavedData, null);
  return saved as SavedData<T> | null;
}

export function saveData<T>(store: KeyValueStore, key: string, saved: SavedData<T>): Promise<void> {
  return saveStoredJson(store, key, saved);
}
