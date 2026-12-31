import { useEffect, useRef, useState } from "react";

import type { DataResult, FetchFunction } from "../../lib/api/dataSource";
import { backendAddress, backendFor } from "../../settings/backendAddress";
import { useSettings } from "../../settings/SettingsContext";
import { useUniversity } from "../../university/UniversityContext";
import { withSavedCopy, type SavedCopy } from "./savedCopy";

/** A load of the data of a department from the backend of its university. */
export type DepartmentLoad<T> = (
  backend: string | null,
  departmentId: string,
  fetchFunction?: FetchFunction,
) => Promise<DataResult<T>>;

/**
 * Loads data of the chosen department, again when the department or the backend changes, and on
 * `reload`. Pass a `load` defined outside the component, so it loads only when needed. Each answer
 * is kept on the device as `saved` says, and that copy is shown when the backend does not answer.
 *
 * Each load has a key: what it asked for, and how many times `reload` was called. An answer whose
 * key is not the current one is not shown, so the screen shows "loading" at once after a change,
 * and a late answer for an old department is dropped.
 */
export function useDepartmentData<T>(
  load: DepartmentLoad<T>,
  fetchFunction: FetchFunction | undefined,
  saved: SavedCopy,
): { result: DataResult<T> | "loading"; reload: () => void } {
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
  const { store: savedStore, kind: savedKind } = saved;
  const [attempt, setAttempt] = useState(0);
  const key = `${backend ?? "demo"}|${universityId ?? "none"}|${departmentId ?? "none"}|${attempt}`;
  const [answer, setAnswer] = useState<{ key: string; result: DataResult<T> } | null>(null);
  const currentKey = useRef(key);

  useEffect(() => {
    currentKey.current = key;
    if (universityId === null || departmentId === null) {
      return;
    }
    void load(backend, departmentId, fetchFunction)
      .then((result) =>
        withSavedCopy(
          result,
          { store: savedStore, kind: savedKind },
          { universityId, departmentId },
          new Date(),
        ),
      )
      .then((result) => {
        if (currentKey.current === key) {
          setAnswer({ key, result });
        }
      });
  }, [key, load, backend, departmentId, universityId, fetchFunction, savedStore, savedKind]);

  return {
    result: answer !== null && answer.key === key ? answer.result : "loading",
    reload: () => setAttempt((count) => count + 1),
  };
}
