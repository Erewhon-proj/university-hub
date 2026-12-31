/**
 * The saved news. Each one is kept whole on the phone, so it stays after the backend drops it,
 * and it never reaches the backend.
 */
import type { NewsItem, NewsType } from "../../lib/api/news";
import { isListOf, isNullOr, isRecord, isString } from "../../lib/storage/checks";
import { ALL_TYPES } from "./filters";

/** Whether the news item at `url` is saved. */
export function isSaved(saved: readonly NewsItem[], url: string): boolean {
  return saved.some((item) => item.url === url);
}

/** Saves a news item, or removes it when it is saved. The list stays newest first. */
export function toggleSaved(saved: readonly NewsItem[], item: NewsItem): NewsItem[] {
  if (isSaved(saved, item.url)) {
    return saved.filter((other) => other.url !== item.url);
  }
  return [...saved, item].sort(
    (first, second) => Date.parse(second.publishedAt) - Date.parse(first.publishedAt),
  );
}

/**
 * Reads the stored saved news. A news item of a type this version of the app does not know, such
 * as one added later to the backend, is kept as "other". Only an item that cannot be read is left
 * out: the others stay, because the backend may no longer have them.
 */
export function parseSaved(raw: unknown): NewsItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(isStoredNewsItem).map((item) => ({ ...item, type: knownType(item.type) }));
}

/** A stored news item, whose type may be one this version of the app does not know. */
type StoredNewsItem = Omit<NewsItem, "type"> & { type: string };

function knownType(type: string): NewsType {
  return ALL_TYPES.find((known) => known === type) ?? "other";
}

function isLink(raw: unknown): raw is NewsItem["links"][number] {
  return isRecord(raw) && isString(raw.text) && isString(raw.url);
}

function isStoredNewsItem(raw: unknown): raw is StoredNewsItem {
  return (
    isRecord(raw) &&
    isString(raw.url) &&
    isString(raw.title) &&
    isString(raw.publishedAt) &&
    !Number.isNaN(Date.parse(raw.publishedAt)) &&
    isNullOr(raw.department, isString) &&
    isListOf(raw.courses, isString) &&
    isString(raw.type) &&
    isNullOr(raw.author, isString) &&
    isListOf(raw.paragraphs, isString) &&
    isListOf(raw.links, isLink) &&
    isString(raw.language)
  );
}
