/**
 * The news of several departments, listed together. Every feed of a department repeats the news
 * of the university, so they are merged by address.
 */
import type { DataResult } from "../../lib/api/dataSource";
import type { NewsFeed, NewsItem } from "../../lib/api/news";

/** The news of the feeds, each once, newest first. */
export function mergeFeeds(feeds: readonly NewsFeed[]): NewsItem[] {
  const byUrl = new Map<string, NewsItem>();
  for (const item of feeds.flatMap((feed) => feed.news)) {
    if (!byUrl.has(item.url)) {
      byUrl.set(item.url, item);
    }
  }
  return [...byUrl.values()].sort(
    (first, second) => Date.parse(second.publishedAt) - Date.parse(first.publishedAt),
  );
}

/** The news of another department as far as they arrived: `undefined` while they load. */
export type OtherAnswer<T> = { place: T; result: DataResult<NewsFeed> | undefined };

/**
 * The news of the chosen department with those of the other departments that arrived. The
 * chosen one decides: while it loads or when it fails, so does the whole. Another department that
 * failed is named in `failed`, and one still loading is simply not listed yet.
 */
export function combineResults<T>(
  own: DataResult<NewsFeed> | undefined,
  others: readonly OtherAnswer<T>[],
): { result: DataResult<NewsFeed> | undefined; failed: T[] } {
  if (own === undefined || own.source === "error") {
    return { result: own, failed: [] };
  }
  const feeds = others.flatMap(({ result }) =>
    result === undefined || result.source === "error" ? [] : [result.data],
  );
  const news = mergeFeeds([own.data, ...feeds]);
  return {
    result: { source: own.source, data: { news, collectedAt: own.data.collectedAt } },
    failed: others.filter(({ result }) => result?.source === "error").map(({ place }) => place),
  };
}

/**
 * The news item at an address. The router gives the address of the detail back decoded, such as
 * "dell’ateneo" for "dell%E2%80%99ateneo", so both are compared decoded.
 */
export function findNews(items: readonly NewsItem[], url: string): NewsItem | null {
  const wanted = decoded(url);
  return items.find((item) => decoded(item.url) === wanted) ?? null;
}

/** An address with its percent escapes decoded, or as it is when they are not valid. */
function decoded(url: string): string {
  try {
    return decodeURIComponent(url);
  } catch {
    return url;
  }
}
