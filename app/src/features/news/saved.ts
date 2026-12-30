/**
 * The saved news. Each one is kept whole on the phone, so it stays after the backend drops it,
 * and it never reaches the backend.
 */
import type { NewsItem } from "../../lib/api/news";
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

/** Reads the stored saved news. Anything of another shape throws, so the list starts empty. */
export function parseSaved(raw: unknown): NewsItem[] {
  if (!Array.isArray(raw) || !raw.every(isNewsItem)) {
    throw new Error("Stored saved news of another shape");
  }
  return raw;
}

function isNewsItem(raw: unknown): raw is NewsItem {
  const item = raw as Partial<Record<keyof NewsItem, unknown>> | null;
  return (
    typeof item?.url === "string" &&
    typeof item.title === "string" &&
    typeof item.publishedAt === "string" &&
    !Number.isNaN(Date.parse(item.publishedAt)) &&
    (item.department === null || typeof item.department === "string") &&
    isTextList(item.courses) &&
    ALL_TYPES.includes(item.type as NewsItem["type"]) &&
    (item.author === null || typeof item.author === "string") &&
    isTextList(item.paragraphs) &&
    Array.isArray(item.links) &&
    item.links.every(
      (link: unknown) =>
        typeof (link as { text?: unknown }).text === "string" &&
        typeof (link as { url?: unknown }).url === "string",
    ) &&
    typeof item.language === "string"
  );
}

function isTextList(raw: unknown): raw is string[] {
  return Array.isArray(raw) && raw.every((value) => typeof value === "string");
}
