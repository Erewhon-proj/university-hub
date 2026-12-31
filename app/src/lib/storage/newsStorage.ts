import { parseFilters, type StoredFilters } from "../../features/news/filters";
import { parseSaved } from "../../features/news/saved";
import type { NewsItem } from "../api/news";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/** The filters of the News tab, with the department and course they were chosen for. */
export const NEWS_FILTERS_KEY = "hub.newsFilters";

/** The saved news, kept whole: they stay after the backend drops them. */
export const SAVED_NEWS_KEY = "hub.savedNews";

/** Reads the filters. Nothing stored, or nothing readable, gives `null`. */
export function loadNewsFilters(store: KeyValueStore): Promise<StoredFilters | null> {
  return loadStoredJson<StoredFilters | null>(store, NEWS_FILTERS_KEY, parseFilters, null);
}

/** Writes the filters. */
export function saveNewsFilters(store: KeyValueStore, filters: StoredFilters): Promise<void> {
  return saveStoredJson(store, NEWS_FILTERS_KEY, filters);
}

/** Reads the saved news. Nothing stored, or nothing readable, gives an empty list. */
export function loadSavedNews(store: KeyValueStore): Promise<NewsItem[]> {
  return loadStoredJson(store, SAVED_NEWS_KEY, parseSaved, []);
}

/** Writes the saved news. */
export function saveSavedNews(store: KeyValueStore, saved: readonly NewsItem[]): Promise<void> {
  return saveStoredJson(store, SAVED_NEWS_KEY, saved);
}
