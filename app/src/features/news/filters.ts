/**
 * The filters of the news together: source, type, period, search and the saved ones. The stored
 * filters remember the department and the course they were chosen for, so a change of either
 * starts again from the defaults.
 */
import type { NewsItem, NewsType } from "../../lib/api/news";
import type { DegreeCourse } from "../../lib/api/universities";
import { ALL_TIME, passesPeriod, type Period } from "./periods";
import { matchesSearch } from "./search";
import { initialSources, passesSource, type SourceId } from "./sources";

/** Every type of news, in the order the type filter lists them. */
export const ALL_TYPES: readonly NewsType[] = [
  "exams",
  "calls",
  "teaching",
  "graduation",
  "events",
  "internships",
  "other",
];

export type NewsFilters = { sources: SourceId[]; types: NewsType[]; period: Period };

/** The filters as they are stored, with the choice they belong to. */
export type StoredFilters = {
  departmentId: string;
  courseId: string | null;
  filters: NewsFilters;
};

/** The filters of a new choice: its sources, every type and all time. */
export function defaultFilters(departmentId: string, course: DegreeCourse | null): NewsFilters {
  return { sources: initialSources(departmentId, course), types: [...ALL_TYPES], period: ALL_TIME };
}

/** The stored filters when they belong to this choice, else the defaults. */
export function filtersFor(
  stored: StoredFilters | null,
  departmentId: string,
  course: DegreeCourse | null,
): NewsFilters {
  const courseId = course?.id ?? null;
  if (stored === null || stored.departmentId !== departmentId || stored.courseId !== courseId) {
    return defaultFilters(departmentId, course);
  }
  return stored.filters;
}

type VisibleNewsInput = {
  items: readonly NewsItem[];
  filters: NewsFilters;
  query: string;
  /** Only the saved news are listed: then the source does not count, as they may be of another. */
  savedOnly: boolean;
  now: Date;
};

/** The news to list, in the order they are given. */
export function visibleNews({
  items,
  filters,
  query,
  savedOnly,
  now,
}: VisibleNewsInput): NewsItem[] {
  return items.filter(
    (item) =>
      (savedOnly || passesSource(item, filters.sources)) &&
      filters.types.includes(item.type) &&
      passesPeriod(item, filters.period, now) &&
      matchesSearch(item, query),
  );
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
// Every source but the university names its department, and a course also its own id.
const SOURCE = /^(university|department:[^:]+|course:[^:]+:.+)$/;

/** Reads stored filters. Anything of another shape throws, so the defaults are used instead. */
export function parseFilters(raw: unknown): StoredFilters {
  const stored = raw as Partial<StoredFilters> | null;
  const filters = stored?.filters as Partial<NewsFilters> | undefined;
  const valid =
    typeof stored?.departmentId === "string" &&
    (stored.courseId === null || typeof stored.courseId === "string") &&
    Array.isArray(filters?.sources) &&
    filters.sources.every((source) => typeof source === "string" && SOURCE.test(source)) &&
    Array.isArray(filters.types) &&
    filters.types.every((type) => ALL_TYPES.includes(type)) &&
    isPeriod(filters.period);
  if (!valid) {
    throw new Error("Stored news filters of another shape");
  }
  return stored as StoredFilters;
}

function isPeriod(raw: unknown): raw is Period {
  const period = raw as Partial<Record<string, unknown>> | null;
  switch (period?.kind) {
    case "all":
      return true;
    case "lastDays":
      return period.days === 7 || period.days === 30;
    case "range":
      return (
        typeof period.from === "string" &&
        DAY.test(period.from) &&
        typeof period.to === "string" &&
        DAY.test(period.to)
      );
    default:
      return false;
  }
}

/** Adds a type to the chosen ones, or removes it when it is chosen. They keep the order of the list. */
export function toggleType(types: readonly NewsType[], type: NewsType): NewsType[] {
  return types.includes(type)
    ? types.filter((other) => other !== type)
    : ALL_TYPES.filter((other) => other === type || types.includes(other));
}
