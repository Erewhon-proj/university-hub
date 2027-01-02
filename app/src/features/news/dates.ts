/**
 * Days and moments as the news screens write them, in the language of the app. Days are local
 * days written as `YYYY-MM-DD`, as in `periods.ts`.
 */
import type { Language } from "../../settings/settings";
import { localDay } from "../../lib/localDay";
import { dateOfDay, type Period } from "./periods";

/** A day in short, such as "5 dic". */
export function shortDay(day: string, language: Language): string {
  return new Intl.DateTimeFormat(language, { day: "numeric", month: "short" }).format(
    dateOfDay(day),
  );
}

/** A day in full, for screen readers, such as "sabato 5 dicembre 2026". */
export function fullDay(day: string, language: Language): string {
  return new Intl.DateTimeFormat(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateOfDay(day));
}

/** The name of a month with its year, such as "dicembre 2026". */
export function monthName(year: number, month: number, language: Language): string {
  return new Intl.DateTimeFormat(language, { month: "long", year: "numeric" }).format(
    new Date(year, month, 1),
  );
}

/** The short names of the days of the week, Monday first, as the calendar heads its columns. */
export function weekdayNames(language: Language): string[] {
  const format = new Intl.DateTimeFormat(language, { weekday: "narrow" });
  // 1 January 2024 was a Monday.
  return Array.from({ length: 7 }, (_, index) => format.format(new Date(2024, 0, 1 + index)));
}

/** The day a news item was published, such as "5 dic 2026". */
export function publishedDay(moment: string, language: Language): string {
  return new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(moment));
}

/** The local day of a moment written as text, as `YYYY-MM-DD`. */
export function localDayOf(moment: string): string {
  return localDay(new Date(moment));
}

/** The day of the month and the short month of a moment, such as ["5", "dic"]. */
export function dayAndMonth(moment: string, language: Language): [string, string] {
  const date = new Date(moment);
  const month = new Intl.DateTimeFormat(language, { month: "short" }).format(date);
  return [String(date.getDate()), month.replace(".", "")];
}

/** The hour and minute of a moment on the phone, such as "08:05". */
export function timeOfDay(moment: string, language: Language): string {
  return new Intl.DateTimeFormat(language, { hour: "2-digit", minute: "2-digit" }).format(
    new Date(moment),
  );
}

/** The day of a moment in short, such as "29 dic", or `null` when it is the same day as `now`. */
export function dayUnlessToday(moment: string, now: Date, language: Language): string | null {
  const day = localDayOf(moment);
  return day === localDay(now) ? null : shortDay(day, language);
}

/** The texts of the period that its filter button shows next to its name. */
export type PeriodTexts = { periodShort: { last7: string; last30: string } };

/** The active period in short, or `null` when every news item counts. */
export function periodSummary(
  period: Period,
  texts: PeriodTexts,
  language: Language,
): string | null {
  switch (period.kind) {
    case "all":
      return null;
    case "lastDays":
      return period.days === 7 ? texts.periodShort.last7 : texts.periodShort.last30;
    case "range": {
      const [first, last] =
        period.from <= period.to ? [period.from, period.to] : [period.to, period.from];
      return first === last
        ? shortDay(first, language)
        : `${shortDay(first, language)} – ${shortDay(last, language)}`;
    }
  }
}
