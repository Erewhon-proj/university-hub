import { useCallback, useEffect, useRef, useState } from "react";

import type { DataResult, FetchFunction } from "../../lib/api/dataSource";
import { backendAddress, backendFor } from "../../settings/backendAddress";
import { useSettings } from "../../settings/SettingsContext";
import { useUniversity } from "../../university/UniversityContext";
import { savedCopyWhileChecking, withSavedCopy, type SavedCopy } from "./savedCopy";

/** A load of the data of a department from the backend of its university. */
export type DepartmentLoad<T> = (
  backend: string | null,
  departmentId: string,
  fetchFunction?: FetchFunction,
) => Promise<DataResult<T>>;

/**
 * Loads data of the chosen department, again when the department or the backend changes, and on
 * `reload` or `refresh`. Pass a `load` defined outside the component, so it loads only when needed. Each answer
 * is kept on the device as `saved` says, unless `saved` is null, and that copy is shown when the
 * backend does not answer. While the backend is asked, the copy is shown at once, marked
 * `checking`, and the answer then replaces it, so a backend that does not answer leaves no wait
 * for its time limit.
 *
 * Each load has a key: what it asked for, and how many times it was asked again. An answer whose
 * key is not the current one is not shown, so the screen shows "loading" at once after a change,
 * or the copy of the new department, and a late answer for an old department is dropped. The one
 * exception is `refresh`, which keeps the answer shown for the same place until the new one comes,
 * for a page that loads again each time it is shown.
 */
export function useDepartmentData<T>(
  load: DepartmentLoad<T>,
  fetchFunction: FetchFunction | undefined,
  saved: SavedCopy | null,
): { result: DataResult<T> | "loading"; reload: () => void; refresh: () => void } {
  const { settings } = useSettings();
  const { university, department } = useUniversity();
  const backend = university && backendFor(university.backend, backendAddress(settings));
  // A department is always one of the chosen university.
  const place =
    university !== null && department !== null
      ? { universityId: university.id, departmentId: department.id }
      : null;
  const universityId = place?.universityId ?? null;
  const departmentId = place?.departmentId ?? null;
  // The parts of `saved`, so a new object with the same parts does not load again.
  const savedStore = saved?.store ?? null;
  const savedKind = saved?.kind ?? null;
  const [attempt, setAttempt] = useState({ count: 0, quiet: false });
  const placeKey = `${backend ?? "demo"}|${universityId ?? "none"}|${departmentId ?? "none"}`;
  const key = `${placeKey}|${attempt.count}`;
  const [answer, setAnswer] = useState<{
    key: string;
    placeKey: string;
    result: DataResult<T>;
  } | null>(null);
  const currentKey = useRef(key);

  useEffect(() => {
    currentKey.current = key;
    if (universityId === null || departmentId === null) {
      return;
    }
    const savedPlace = { universityId, departmentId };
    const copy =
      savedStore === null || savedKind === null ? null : { store: savedStore, kind: savedKind };
    // Sample data is never kept as a copy, so a university without a backend has none to show.
    if (backend !== null && copy !== null) {
      void savedCopyWhileChecking<T>(copy, savedPlace).then((result) => {
        if (result !== null && currentKey.current === key) {
          // The answer of the backend, when it came first, stays.
          setAnswer((shown) => (shown?.key === key ? shown : { key, placeKey, result }));
        }
      });
    }
    void load(backend, departmentId, fetchFunction)
      .then((result) =>
        copy === null ? result : withSavedCopy(result, copy, savedPlace, new Date()),
      )
      .then((result) => {
        if (currentKey.current === key) {
          setAnswer({ key, placeKey, result });
        }
      });
  }, [
    key,
    placeKey,
    load,
    backend,
    departmentId,
    universityId,
    fetchFunction,
    savedStore,
    savedKind,
  ]);

  // The same functions at every render, so a caller can load again from an effect.
  const reload = useCallback(
    () => setAttempt((shown) => ({ count: shown.count + 1, quiet: false })),
    [],
  );
  const refresh = useCallback(
    () => setAttempt((shown) => ({ count: shown.count + 1, quiet: true })),
    [],
  );

  const current =
    answer !== null && (answer.key === key || (attempt.quiet && answer.placeKey === placeKey));
  return { result: current ? answer.result : "loading", reload, refresh };
}
