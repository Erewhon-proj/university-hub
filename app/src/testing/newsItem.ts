import type { NewsItem } from "../lib/api/news";

/** An invented news item of the sample university, for tests; `changes` replace its fields. */
export function newsItem(changes: Partial<NewsItem> = {}): NewsItem {
  return {
    url: "https://science.example.test/news/1",
    title: "Lezioni sospese",
    publishedAt: "2026-12-10T09:00:00+01:00",
    department: "science",
    courses: [],
    type: "teaching",
    author: null,
    paragraphs: ["Le lezioni del 12 dicembre sono sospese."],
    links: [],
    language: "it",
    ...changes,
  };
}
