/** The upcoming dates of the exam of a subject, as the lines that the page shows. */
import type { ExamDate } from "../lib/api/exams";

/** One day and time of an exam. */
export type ExamLine = {
  /** As `YYYY-MM-DD`. */
  day: string;
  startTime: string | null;
  place: string | null;
  /** Whether it is an extra date, which can be only for certain students. */
  special: boolean;
  /** Who holds the exam. Empty when every teacher of the subject has the same dates. */
  teachers: string[];
};

type Moment = Pick<ExamDate, "day" | "startTime">;

function momentOf({ day, startTime }: Moment): string {
  return `${day} ${startTime ?? ""}`;
}

/** Orders by day and then by time. In its day, a date without a time comes first. */
export function compareMoments(a: Moment, b: Moment): number {
  const [first, second] = [momentOf(a), momentOf(b)];
  if (first === second) {
    return 0;
  }
  return first < second ? -1 : 1;
}

/** The dates from `today` on. Days written as `YYYY-MM-DD` have the same order as texts. */
function upcomingOf(dates: ExamDate[], today: string): ExamDate[] {
  return dates.filter(({ day }) => day >= today);
}

function groupBy(dates: ExamDate[], keyOf: (date: ExamDate) => string): ExamDate[][] {
  const groups = new Map<string, ExamDate[]>();
  for (const date of dates) {
    const key = keyOf(date);
    groups.set(key, [...(groups.get(key) ?? []), date]);
  }
  return [...groups.values()];
}

/**
 * Whether every teacher has the same days and times from `today` on. A teacher with only past
 * dates counts too: the dates still to come are not theirs.
 */
function haveSameMoments(dates: ExamDate[], today: string): boolean {
  const moments = groupBy(dates, ({ teacher }) => teacher).map((ofTeacher) =>
    [...new Set(upcomingOf(ofTeacher, today).map(momentOf))].sort().join(),
  );
  return new Set(moments).size <= 1;
}

/** Whether the dates of one moment are in two places. A missing place is not another place. */
function haveManyPlaces(dates: ExamDate[]): boolean {
  return new Set(dates.flatMap(({ place }) => place ?? [])).size > 1;
}

/**
 * The dates from `today` on, in order. Teachers with the same day and time share one line, or one
 * line for each place when the places differ. The names are given only when they tell the student
 * something: when the dates or the places depend on the teacher.
 */
export function examLines(dates: ExamDate[], today: string): ExamLine[] {
  const moments = groupBy(upcomingOf(dates, today), momentOf).sort(([a], [b]) =>
    compareMoments(a, b),
  );
  const needsNames = !haveSameMoments(dates, today) || moments.some(haveManyPlaces);
  return moments
    .flatMap((moment) =>
      haveManyPlaces(moment) ? groupBy(moment, ({ place }) => place ?? "") : [moment],
    )
    .map((line) => ({
      day: line[0].day,
      startTime: line[0].startTime,
      place: line.find(({ place }) => place !== null)?.place ?? null,
      special: line.every(({ session }) => session === "special"),
      teachers: needsNames ? [...new Set(line.map(({ teacher }) => teacher))] : [],
    }));
}

/** A day of the backend as the student reads it, for example "18/01/2027". */
export function examDayText(day: string): string {
  // Read from the text: as a `Date` it would be midnight in London, the day before in America.
  return day.split("-").reverse().join("/");
}

/** A time of the backend without its seconds, for example "09:00". */
export function examTimeText(time: string): string {
  return time.slice(0, 5);
}
