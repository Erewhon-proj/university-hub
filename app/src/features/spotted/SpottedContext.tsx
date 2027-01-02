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
   * The marks as they were when the page was shown, so the posts that came after keep their "new"
   * label for the whole visit, through every load. `null` at the first visit, `undefined` until
   * known or while the posts shown were loaded out of sight.
   */
  seenBefore: SeenMarks | null | undefined;
};

/** One time the page is on screen: the marks at its start, and what it has shown since. */
type Visit = {
  before: SeenMarks | null;
  seen: SeenMarks | null;
  result: DataResult<SpottedFeed> | null;
};

/**
 * The Spotted posts of the chosen department, with no copy on the device. A visit starts when the
 * page is `shown` and ends when it is not: the posts loaded during a visit become the seen ones,
 * and posts loaded out of sight, after a change of department in another page, are not.
 */
export function useSpotted(shown: boolean): SpottedState {
  const context = use(SpottedContext);
  if (context === null) {
    throw new Error("useSpotted needs a SpottedProvider");
  }
  const { fetchFunction, marks, remember } = context;
  const { result, reload, refresh } = useDepartmentData(loadSpotted, fetchFunction, null);
  const [visit, setVisit] = useState<Visit | null>(null);

  // The visit follows the page during the render, so no label ever shows the marks it sets.
  if (!shown && visit !== null) {
    setVisit(null);
  } else if (shown && visit === null && marks !== undefined) {
    setVisit({ before: marks, seen: marks, result: null });
  } else if (
    visit !== null &&
    result !== "loading" &&
    result.source === "backend" &&
    visit.result !== result
  ) {
    setVisit({ ...visit, seen: seenAfter(visit.seen, result.data.posts), result });
  }

  useEffect(() => {
    if (visit !== null && visit.result !== null && visit.seen !== null) {
      remember(visit.seen);
    }
  }, [visit, remember]);

  return {
    result,
    reload,
    refresh,
    seenBefore: visit !== null && visit.result === result ? visit.before : undefined,
  };
}
