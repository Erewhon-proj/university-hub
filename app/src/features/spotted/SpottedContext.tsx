import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";

import type { DataResult, FetchFunction } from "../../lib/api/dataSource";
import { loadSpotted, type SpottedFeed } from "../../lib/api/spotted";
import type { KeyValueStore } from "../../lib/storage/keyValueStore";
import { loadSeenMarks, saveSeenMarks } from "../../lib/storage/spottedStorage";
import { useDepartmentData } from "../services/useDepartmentData";
import { seenAfter, type SeenMarks } from "./spotted";

type SpottedContextValue = {
  fetchFunction?: FetchFunction;
  /** The marks of the posts seen, `undefined` until they are read from the device. */
  marks: SeenMarks | null | undefined;
  /** Keeps new marks, on the device too. */
  remember: (marks: SeenMarks) => void;
};

const SpottedContext = createContext<SpottedContextValue | null>(null);

type SpottedProviderProps = {
  store: KeyValueStore;
  fetchFunction?: FetchFunction;
  children: ReactNode;
};

/**
 * Keeps, for the Spotted page, the backend to ask and the marks of the posts seen, read once from
 * the device. The posts load when the page is first shown and again each time it is shown, and
 * are never kept on the device.
 */
export function SpottedProvider({ store, fetchFunction, children }: SpottedProviderProps) {
  const [marks, setMarks] = useState<SeenMarks | null>();

  useEffect(() => {
    void loadSeenMarks(store).then(setMarks);
  }, [store]);

  // The same function while the store is the same, so only a new visit sets the marks.
  const remember = useCallback(
    (next: SeenMarks) => {
      setMarks(next);
      // A failed save is not shown: the marks still apply until the app is closed.
      saveSeenMarks(store, next).catch(() => {});
    },
    [store],
  );

  return <SpottedContext value={{ fetchFunction, marks, remember }}>{children}</SpottedContext>;
}

type SpottedState = {
  result: DataResult<SpottedFeed> | "loading";
  reload: () => void;
  /** Loads again, and keeps the posts shown until the new ones come. */
  refresh: () => void;
  /**
   * The marks as they were before the posts shown were loaded, so the posts that came after keep
   * their "new" label while the page is open. `null` at the first visit, `undefined` until known.
   */
  seenBefore: SeenMarks | null | undefined;
};

/**
 * The Spotted posts of the chosen department, loaded while the caller is on screen, with no copy
 * on the device. Each load from the backend counts as a visit: its posts become the seen ones.
 */
export function useSpotted(): SpottedState {
  const context = use(SpottedContext);
  if (context === null) {
    throw new Error("useSpotted needs a SpottedProvider");
  }
  const { fetchFunction, marks, remember } = context;
  const { result, reload, refresh } = useDepartmentData(loadSpotted, fetchFunction, null);
  // The marks before one load, tied to its result, so a later load is compared afresh.
  const [before, setBefore] = useState<{
    result: DataResult<SpottedFeed>;
    marks: SeenMarks | null;
  } | null>(null);

  // A new answer of the backend, once the marks are read, is a visit: the marks before it are
  // kept with it, during the render, so its labels never show the marks it sets itself.
  if (
    marks !== undefined &&
    result !== "loading" &&
    result.source === "backend" &&
    before?.result !== result
  ) {
    setBefore({ result, marks });
  }

  useEffect(() => {
    if (before !== null && before.result.source === "backend") {
      remember(seenAfter(before.marks, before.result.data.posts));
    }
  }, [before, remember]);

  return {
    result,
    reload,
    refresh,
    seenBefore: before !== null && before.result === result ? before.marks : undefined,
  };
}
