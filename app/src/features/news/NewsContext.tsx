import { createContext, use, useEffect, useRef, useState, type ReactNode } from "react";

import type { DataResult, FetchFunction } from "../../lib/api/dataSource";
import { loadNews, type NewsFeed, type NewsItem } from "../../lib/api/news";
import type { Department } from "../../lib/api/universities";
import type { KeyValueStore } from "../../lib/storage/keyValueStore";
import {
  loadNewsFilters,
  loadSavedNews,
  saveNewsFilters,
  saveSavedNews,
} from "../../lib/storage/newsStorage";
import { backendAddress, backendFor } from "../../settings/backendAddress";
import { useSettings } from "../../settings/SettingsContext";
import { useUniversity } from "../../university/UniversityContext";
import { combineResults, findNews } from "./feeds";
import { defaultFilters, filtersFor, type NewsFilters, type StoredFilters } from "./filters";
import { sampleFeed } from "./sampleNews";
import { toggleSaved } from "./saved";
import { departmentsOf } from "./sources";

type NewsContextValue = {
  /**
   * The news of the chosen department, with those of the other departments the source filter
   * picks, `undefined` while the chosen ones load.
   */
  result: DataResult<NewsFeed> | undefined;
  /** The other departments picked whose news could not be loaded. */
  failed: Department[];
  /** Loads the news again, of every department picked. */
  reload: () => void;
  filters: NewsFilters;
  /** Changes the filters: they are stored with the department and course they belong to. */
  setFilters: (filters: NewsFilters) => void;
  /** Goes back to the filters of a new choice. */
  resetFilters: () => void;
  /** The saved news, newest first. */
  saved: NewsItem[];
  /** Saves a news item whole, or removes it when it is saved. */
  toggle: (item: NewsItem) => void;
  /** The news item at `url`, among the loaded news and then the saved ones. */
  find: (url: string) => NewsItem | null;
};

// Without a provider, as in the tests of single components, nothing loads and changes are ignored.
const NewsContext = createContext<NewsContextValue>({
  result: undefined,
  failed: [],
  reload: () => {},
  filters: defaultFilters("", null),
  setFilters: () => {},
  resetFilters: () => {},
  saved: [],
  toggle: () => {},
  find: () => null,
});

type NewsProviderProps = {
  store: KeyValueStore;
  fetchFunction?: FetchFunction;
  children: ReactNode;
};

/**
 * Shares the news of the chosen department, the filters and the saved news between the list and
 * the detail screen. The news load again when the university, the department or the backend
 * address change.
 */
export function NewsProvider({ store, fetchFunction, children }: NewsProviderProps) {
  const { university, department, course } = useUniversity();
  const { settings } = useSettings();
  // The answers by request, so an answer to an earlier request is never taken for a newer one.
  const [answers, setAnswers] = useState<Record<string, DataResult<NewsFeed>>>({});
  const asked = useRef(new Set<string>());
  const [loads, setLoads] = useState(0);
  // `undefined` until the stored values are read.
  const [stored, setStored] = useState<StoredFilters | null>();
  const [saved, setSaved] = useState<NewsItem[]>([]);

  const backend = university && backendFor(university.backend, backendAddress(settings));
  const departmentId = department?.id ?? "";
  const filters = filtersFor(stored ?? null, departmentId, course);
  const others = departmentsOf(filters.sources).filter((id) => id !== departmentId);
  // The chosen department first, then the others picked, as far as the index knows them.
  const wanted = [departmentId, ...others].join(" ");

  useEffect(() => {
    void loadNewsFilters(store).then(setStored);
    void loadSavedNews(store).then(setSaved);
  }, [store]);

  useEffect(() => {
    if (university === null || department === null) {
      return;
    }
    // Each department is asked once for each load, only while it is picked.
    for (const id of wanted.split(" ")) {
      const place = university.departments.find((candidate) => candidate.id === id);
      const request = requestOf(backend, id, loads);
      if (place === undefined || asked.current.has(request)) {
        continue;
      }
      asked.current.add(request);
      void loadNews(backend, id, sampleFeed(place), fetchFunction).then((result) => {
        setAnswers((earlier) => ({ ...earlier, [request]: result }));
      });
    }
  }, [university, department, backend, fetchFunction, loads, wanted]);

  const otherPlaces = (university?.departments ?? []).filter(({ id }) => others.includes(id));
  const { result, failed } =
    university === null || department === null
      ? { result: { source: "error" } as const, failed: [] }
      : combineResults(
          answers[requestOf(backend, department.id, loads)],
          otherPlaces.map((place) => ({
            place,
            result: answers[requestOf(backend, place.id, loads)],
          })),
        );

  function setFilters(next: NewsFilters) {
    const value: StoredFilters = { departmentId, courseId: course?.id ?? null, filters: next };
    setStored(value);
    // A failed save is not shown: the filters still apply until the app is closed.
    saveNewsFilters(store, value).catch(() => {});
  }

  function toggle(item: NewsItem) {
    const next = toggleSaved(saved, item);
    setSaved(next);
    saveSavedNews(store, next).catch(() => {});
  }

  function find(url: string): NewsItem | null {
    const loaded = result?.source === "error" ? [] : (result?.data.news ?? []);
    return findNews([...loaded, ...saved], url);
  }

  return (
    <NewsContext
      value={{
        result,
        failed,
        reload: () => {
          setLoads((count) => count + 1);
          setAnswers({});
        },
        filters,
        setFilters,
        resetFilters: () => setFilters(defaultFilters(departmentId, course)),
        saved,
        toggle,
        find,
      }}
    >
      {children}
    </NewsContext>
  );
}

/** The key of one request: the news of a department from a backend, for one load. */
function requestOf(backend: string | null, departmentId: string, loads: number): string {
  return `${backend ?? "demo"} ${departmentId} ${loads}`;
}

/** The news of the chosen department, the filters and the saved news. */
export function useNews(): NewsContextValue {
  return use(NewsContext);
}
