/** The exams still to be taken, and what is known of the dates of each one. */
import type { CopyState } from "../lib/api/copyState";
import type { ExamCalendar } from "../lib/api/exams";
import type { ChosenSubject } from "../subjects/chosenSubjects";
import { compareMoments, examLines, type ExamLine } from "./examDates";
import { examPlaceKey, type ExamPlace } from "./examPlace";

/** What is known of each course, by the key of its place. */
export type ExamStates = Record<string, CopyState<ExamCalendar>>;

export type ExamEntry = {
  subject: ChosenSubject;
  /**
   * - `dates`: it has upcoming dates, in `lines`.
   * - `none`: its course has no upcoming date for it.
   * - `byHand`: it has no code, so its dates cannot be found.
   * - `loading`: the dates of its course are on their way.
   * - `unavailable`: the backend did not answer, or does not know the course, and there is no copy.
   */
  status: "dates" | "none" | "byHand" | "loading" | "unavailable";
  lines: ExamLine[];
};

function toBeTaken(subjects: ChosenSubject[]): ChosenSubject[] {
  return subjects.filter(({ result }) => result === null);
}

/**
 * The course with the dates of a subject: the one it comes from, or the student's own. A subject
 * written by hand has none.
 */
function placeOf(subject: ChosenSubject, ownPlace: ExamPlace | null): ExamPlace | null {
  if (subject.code === null) {
    return null;
  }
  return subject.origin === null
    ? ownPlace
    : { universityId: subject.origin.universityId, courseId: subject.origin.course.id };
}

/** The courses whose dates are needed, once each. */
export function examPlaces(subjects: ChosenSubject[], ownPlace: ExamPlace | null): ExamPlace[] {
  const places = toBeTaken(subjects).flatMap((subject) => placeOf(subject, ownPlace) ?? []);
  return [...new Map(places.map((place) => [examPlaceKey(place), place])).values()];
}

function entryOf(
  subject: ChosenSubject,
  ownPlace: ExamPlace | null,
  states: ExamStates,
  today: string,
): ExamEntry {
  const place = placeOf(subject, ownPlace);
  if (place === null) {
    return { subject, status: "byHand", lines: [] };
  }
  // A course that was not asked for yet has no state.
  const state = states[examPlaceKey(place)];
  const calendar = state?.data ?? null;
  if (calendar === null) {
    const isAnswerMissing = state?.status === "failed" || state?.status === "notServed";
    return { subject, status: isAnswerMissing ? "unavailable" : "loading", lines: [] };
  }
  const exams = calendar.subjects.find(({ code }) => code === subject.code);
  const lines = examLines(exams?.dates ?? [], today);
  return { subject, status: lines.length === 0 ? "none" : "dates", lines };
}

/**
 * The exams still to be taken: first those with a date, from the nearest, then the others in the
 * order of the booklet.
 */
export function examList(
  subjects: ChosenSubject[],
  ownPlace: ExamPlace | null,
  states: ExamStates,
  today: string,
): ExamEntry[] {
  const entries = toBeTaken(subjects).map((subject) => entryOf(subject, ownPlace, states, today));
  const withDates = entries.filter(({ status }) => status === "dates");
  return [
    ...withDates.sort((a, b) => compareMoments(a.lines[0], b.lines[0])),
    ...entries.filter(({ status }) => status !== "dates"),
  ];
}

/**
 * Whether the page says that a course was not updated, in the box that also offers to ask again.
 * A course that the backend does not know counts only when its copy is shown, because the box says
 * how old the copy is. Without a copy the box would offer only a retry that cannot help.
 */
export function isNotUpdated({ data, status }: CopyState<ExamCalendar>): boolean {
  return status === "failed" || (status === "notServed" && data !== null);
}

/**
 * When the dates of the courses that were not updated were collected: the oldest moment, or `null`
 * when none of them has a copy.
 */
export function oldestFailedCopy(states: ExamStates): string | null {
  const moments = Object.values(states)
    .filter(isNotUpdated)
    .flatMap(({ data }) => data?.collectedAt ?? []);
  // Every moment is written in the same way, so the oldest is the first in the order of texts.
  return moments.sort()[0] ?? null;
}
