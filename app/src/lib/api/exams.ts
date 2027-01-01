/** The exam dates of a degree course, as the backend serves them. */
import { fetchFromBackend, type BackendResult, type FetchFunction } from "./dataSource";
import type { components } from "./schema";

export type ExamCalendar = components["schemas"]["ExamCalendar"];
export type SubjectExams = components["schemas"]["SubjectExams"];
export type ExamDate = components["schemas"]["ExamDate"];
export type ExamSession = components["schemas"]["ExamSession"];

/**
 * How long the calendar of a course may take. The backend may have to read it from four pages of
 * the university site first, which asks to wait 10 seconds between two pages.
 */
export const EXAMS_TIMEOUT_MS = 60_000;

/** Load every exam date of a degree course in the current academic year, past ones included. */
export function loadExams(
  baseUrl: string,
  courseId: string,
  fetchFunction?: FetchFunction,
): Promise<BackendResult<ExamCalendar>> {
  return fetchFromBackend(
    baseUrl,
    (client, signal) =>
      client.GET("/v1/degree-courses/{course_id}/exams", {
        params: { path: { course_id: courseId } },
        signal,
      }),
    fetchFunction,
    EXAMS_TIMEOUT_MS,
  );
}
