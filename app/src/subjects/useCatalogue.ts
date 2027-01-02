import { useCallback, useEffect, useReducer, useRef } from "react";

import { NOTHING_YET, nextCopyState, type CopyState } from "../lib/api/copyState";
import { loadSubjects, type SubjectCatalogue } from "../lib/api/subjects";
import { loadCatalogueCopy, saveCatalogueCopy } from "../lib/storage/subjectStorage";
import { backendAddress } from "../settings/backendAddress";
import { useSettings } from "../settings/SettingsContext";
import { useSubjects } from "./SubjectsContext";

type CatalogueCopyState = CopyState<SubjectCatalogue>;

type Catalogue = {
  /** What is shown: the answer of the backend, or the copy until it comes. */
  catalogue: SubjectCatalogue | null;
  status: CatalogueCopyState["status"];
  /** Asks the backend again, after a failure. */
  retry: () => void;
};

/**
 * The catalogue of a course, for the page that shows it. When the page opens, the copy on the
 * device is shown at once and the backend is asked for the current catalogue, which replaces it.
 * `copyKey` is the key of the list of the course: a copy with another key is not used. The device
 * keeps one copy, for the student's own course: with `null` it is neither used nor replaced.
 */
export function useCatalogue(copyKey: string | null, courseId: string): Catalogue {
  const { settings } = useSettings();
  const { store } = useSubjects();
  const address = backendAddress(settings);
  const [state, dispatch] = useReducer(nextCopyState<SubjectCatalogue>, NOTHING_YET);
  const lastRequest = useRef(0);

  const load = useCallback(() => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    // An answer is old when the page has closed or a newer request has started.
    const isOld = () => request !== lastRequest.current;

    if (copyKey !== null) {
      void loadCatalogueCopy(store).then((copy) => {
        if (!isOld() && copy?.key === copyKey) {
          dispatch({ type: "copyRead", data: copy.catalogue });
        }
      });
    }
    void loadSubjects(address, courseId).then((result) => {
      if (isOld()) {
        return;
      }
      if (result.source === "error") {
        dispatch({ type: result.answered ? "notServed" : "failed" });
        return;
      }
      dispatch({ type: "answered", data: result.data });
      if (copyKey !== null) {
        // A failed save is not shown: the catalogue still applies until the page is closed.
        saveCatalogueCopy(store, { key: copyKey, catalogue: result.data }).catch(() => {});
      }
    });
  }, [address, copyKey, courseId, store]);

  // When the page opens, and again when the course or the address of the backend changes.
  useEffect(() => {
    dispatch({ type: "opened" });
    load();
    return () => {
      lastRequest.current += 1;
    };
  }, [load]);

  function retry() {
    dispatch({ type: "retried" });
    load();
  }

  return { catalogue: state.data, status: state.status, retry };
}
