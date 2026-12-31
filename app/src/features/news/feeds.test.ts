import type { DataResult } from "../../lib/api/dataSource";
import type { NewsFeed } from "../../lib/api/news";
import { newsItem } from "../../testing/newsItem";
import { combineResults, findNews, mergeFeeds } from "./feeds";

const shared = newsItem({ url: "u", department: null, publishedAt: "2026-12-20T09:00:00Z" });
const science = newsItem({ url: "s", publishedAt: "2026-12-10T09:00:00Z" });
const arts = newsItem({ url: "a", department: "arts", publishedAt: "2026-12-15T09:00:00Z" });
const scienceFeed: NewsFeed = { news: [shared, science], collectedAt: "2026-12-30T08:00:00Z" };
const artsFeed: NewsFeed = { news: [shared, arts], collectedAt: "2026-12-30T07:00:00Z" };

describe("mergeFeeds", () => {
  it("lists every news item once, newest first", () => {
    // act
    const news = mergeFeeds([scienceFeed, artsFeed]);

    // assert
    expect(news.map(({ url }) => url)).toEqual(["u", "a", "s"]);
  });
});

describe("combineResults", () => {
  const own: DataResult<NewsFeed> = { source: "backend", data: scienceFeed };

  it.each<[string, DataResult<NewsFeed> | undefined]>([
    ["loads", undefined],
    ["fails", { source: "error" }],
  ])("gives what the chosen department gives while it %s", (_, chosen) => {
    // act
    const combined = combineResults(chosen, [{ place: "arts", result: undefined }]);

    // assert
    expect(combined).toEqual({ result: chosen, failed: [] });
  });

  it("adds the news of the other departments that arrived, with the time of the chosen one", () => {
    // act
    const combined = combineResults(own, [
      { place: "arts", result: { source: "backend", data: artsFeed } },
      { place: "law", result: undefined },
    ]);

    // assert
    expect(combined).toEqual({
      result: {
        source: "backend",
        data: { news: [shared, arts, science], collectedAt: scienceFeed.collectedAt },
      },
      failed: [],
    });
  });

  it("names the other departments that failed and keeps the rest", () => {
    // act
    const combined = combineResults(own, [{ place: "arts", result: { source: "error" } }]);

    // assert
    expect(combined.failed).toEqual(["arts"]);
    expect(combined.result).toEqual({
      source: "backend",
      data: { news: [shared, science], collectedAt: scienceFeed.collectedAt },
    });
  });
});

describe("findNews", () => {
  const encoded = newsItem({ url: "https://example.test/news/dell%E2%80%99ateneo" });
  const broken = newsItem({ url: "https://example.test/news/100%" });

  it.each([
    ["the same address", "https://example.test/news/dell%E2%80%99ateneo", encoded],
    ["the address the router decoded", "https://example.test/news/dell’ateneo", encoded],
    ["an address with a broken escape", "https://example.test/news/100%", broken],
    ["an unknown address", "https://example.test/news/other", null],
  ])("finds the item by %s", (_, url, expected) => {
    // act
    const item = findNews([encoded, broken], url);

    // assert
    expect(item).toBe(expected);
  });
});
