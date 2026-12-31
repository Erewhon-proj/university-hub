/** The subjects of a degree course, as the backend serves them. */
import { fetchFromBackend, type BackendResult, type FetchFunction } from "./dataSource";
import type { components } from "./schema";

export type Subject = components["schemas"]["Subject"];
export type Semester = components["schemas"]["Semester"];
export type SubjectCatalogue = components["schemas"]["SubjectCatalogue"];

/**
 * How long the catalogue may take. The backend may have to read it from the university site
 * first, which can answer slowly and asks to wait 10 seconds between two pages.
 */
export const SUBJECTS_TIMEOUT_MS = 60_000;

/** Load every subject of a degree course. */
export function loadSubjects(
  baseUrl: string,
  courseId: string,
  fetchFunction?: FetchFunction,
): Promise<BackendResult<SubjectCatalogue>> {
  return fetchFromBackend(
    baseUrl,
    (client, signal) =>
      client.GET("/v1/degree-courses/{course_id}/subjects", {
        params: { path: { course_id: courseId } },
        signal,
      }),
    fetchFunction,
    SUBJECTS_TIMEOUT_MS,
  );
}
