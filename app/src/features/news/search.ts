/** The search of the news: in the title, the text and the author, without case or accents. */
import type { NewsItem } from "../../lib/api/news";

/** A text in lower case and without accents, so "Università" and "universita" are the same. */
export function normalized(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Whether a news item holds the searched text. An empty search matches every item. */
export function matchesSearch(
  item: Pick<NewsItem, "title" | "paragraphs" | "author">,
  query: string,
): boolean {
  const wanted = normalized(query.trim());
  if (wanted === "") {
    return true;
  }
  const texts = [item.title, ...item.paragraphs, item.author ?? ""];
  return texts.some((text) => normalized(text).includes(wanted));
}
