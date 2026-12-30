/**
 * A colour for each type of news, so the list can be read by colour too. They are light, with
 * dark text on them, and the same in both themes; the text always names the type as well.
 */
import type { NewsType } from "../../lib/api/news";

export const TYPE_COLORS = {
  exams: "#ffd6e0",
  calls: "#ffe0c7",
  teaching: "#d4f1e4",
  graduation: "#e3dcff",
  events: "#cdeefa",
  internships: "#fff3b0",
  other: "#e8eaed",
} as const satisfies Record<NewsType, string>;

/** The text on a type colour. */
export const TYPE_INK = "#1b2a33";
