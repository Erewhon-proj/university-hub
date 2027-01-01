/**
 * The copy of a department's lists kept on the device: each answer of the backend replaces it, and
 * it stands in for the backend when that does not answer, marked as a saved copy.
 */
import type { DataResult } from "../../lib/api/dataSource";
import type { KeyValueStore } from "../../lib/storage/keyValueStore";
import {
  loadSavedData,
  saveData,
  savedDataKey,
  type SavedKind,
} from "../../lib/storage/savedDataStorage";

/** Where a load keeps its copy, and of what. */
export type SavedCopy = { store: KeyValueStore; kind: SavedKind };

/** The department a load asked for. */
export type SavedPlace = { universityId: string; departmentId: string };

/**
 * Keeps an answer of the backend on the device, or, when the backend does not answer, gives the
 * copy kept from an earlier answer. A backend that answers with an error is reachable, so its
 * error stays: the copy would say that it does not answer. Sample data is never kept: it is not
 * the department's. Without a copy the error stays an error.
 */
export async function withSavedCopy<T>(
  result: DataResult<T>,
  { store, kind }: SavedCopy,
  { universityId, departmentId }: SavedPlace,
  now: Date,
): Promise<DataResult<T>> {
  const key = savedDataKey(kind, universityId, departmentId);
  if (result.source === "backend") {
    // A failed save is not shown: the data still applies until the app is closed.
    await saveData(store, key, { savedAt: now.toISOString(), data: result.data }).catch(() => {});
    return result;
  }
  if (result.source !== "error" || result.answered === true) {
    return result;
  }
  const saved = await loadSavedData<T>(store, key);
  return saved === null ? result : { source: "saved", data: saved.data, savedAt: saved.savedAt };
}

/**
 * The copy kept on the device, to show while the backend is asked again, or `null` when there is
 * none. It is marked `checking`, so it does not say that the backend does not answer.
 */
export async function savedCopyWhileChecking<T>(
  { store, kind }: SavedCopy,
  { universityId, departmentId }: SavedPlace,
): Promise<DataResult<T> | null> {
  const saved = await loadSavedData<T>(store, savedDataKey(kind, universityId, departmentId));
  return saved === null
    ? null
    : { source: "saved", data: saved.data, savedAt: saved.savedAt, checking: true };
}

/** When a copy was saved, as the label shows it: day/month hours:minutes, in local time. */
export function savedAtText(savedAt: string): string {
  const date = new Date(savedAt);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const two = (value: number) => String(value).padStart(2, "0");
  return `${two(date.getDate())}/${two(date.getMonth() + 1)} ${two(date.getHours())}:${two(date.getMinutes())}`;
}
