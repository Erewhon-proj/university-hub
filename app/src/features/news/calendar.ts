/**
 * The month grid of the calendar that picks a range of days. It is built here, with no date
 * library, so the same calendar works on Android, iOS and web.
 */
import { localDay } from "../../lib/localDay";

/** A month: its year and its number, from 0 for January as `Date` counts. */
export type Month = { year: number; month: number };

/** A range being picked: the first day, then the last one. */
export type DayRange = { from: string | null; to: string | null };

/** The month of a moment. */
export function monthOf(moment: Date): Month {
  return { year: moment.getFullYear(), month: moment.getMonth() };
}

/** The month `step` months after this one, or before it for a negative `step`. */
export function addMonths({ year, month }: Month, step: number): Month {
  return monthOf(new Date(year, month + step, 1));
}

/**
 * The weeks of a month, Monday first. Each week holds seven local days as `YYYY-MM-DD`, and
 * `null` for the days of the months around it.
 */
export function monthGrid({ year, month }: Month): (string | null)[][] {
  // `getDay` counts from Sunday: Monday becomes 0.
  const padding = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(padding).fill(null),
    ...Array.from({ length }, (_, index) => localDay(new Date(year, month, index + 1))),
  ];
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** Whether a day is in the range, or is its first day while the last is not picked yet. */
export function isInRange({ from, to }: DayRange, day: string): boolean {
  if (from === null) {
    return false;
  }
  return to === null ? day === from : day >= from && day <= to;
}

/** The range after a tap on a day: the first tap picks the first day, the second the last one. */
export function rangeAfterTap(range: DayRange, day: string): DayRange {
  if (range.from === null || range.to !== null) {
    return { from: day, to: null };
  }
  return day < range.from ? { from: day, to: range.from } : { from: range.from, to: day };
}
