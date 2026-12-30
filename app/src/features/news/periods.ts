/**
 * The period filter of the news. Days are local days of the phone, written as `YYYY-MM-DD`, so a
 * notice published at 23:30 counts on the day the reader saw it.
 */
import type { NewsItem } from "../../lib/api/news";

/** Every news item, the last days up to today, or a range of days with both ends included. */
export type Period =
  | { kind: "all" }
  | { kind: "lastDays"; days: 7 | 30 }
  | { kind: "range"; from: string; to: string };

export const ALL_TIME: Period = { kind: "all" };

/** The local day of a moment, as `YYYY-MM-DD`. */
export function localDay(moment: Date): string {
  const month = String(moment.getMonth() + 1).padStart(2, "0");
  const day = String(moment.getDate()).padStart(2, "0");
  return `${moment.getFullYear()}-${month}-${day}`;
}

/** The local day `YYYY-MM-DD` as a `Date` at its midnight. */
export function dateOfDay(day: string): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

/** The local day `days` before the day of `moment`. */
export function daysBefore(moment: Date, days: number): string {
  return localDay(new Date(moment.getFullYear(), moment.getMonth(), moment.getDate() - days));
}

/** Whether a news item was published in the period, counted up to `now`. */
export function passesPeriod(
  item: Pick<NewsItem, "publishedAt">,
  period: Period,
  now: Date,
): boolean {
  const day = localDay(new Date(item.publishedAt));
  switch (period.kind) {
    case "all":
      return true;
    case "lastDays":
      // Today is one of the days, so seven days start six days ago.
      return day >= daysBefore(now, period.days - 1);
    case "range": {
      const [first, last] =
        period.from <= period.to ? [period.from, period.to] : [period.to, period.from];
      return day >= first && day <= last;
    }
  }
}
