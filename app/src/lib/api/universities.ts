/**
 * The data of the index: the list of universities and the info sheet of one.
 * It comes from the backend at the address passed in, and is real data or an error,
 * never sample data. The stored and the default address come with the settings.
 */
import { fetchFromBackend, type BackendResult, type FetchFunction } from "./dataSource";
import type { components } from "./schema";

export type UniversitySummary = components["schemas"]["UniversitySummary"];
export type University = components["schemas"]["University"];
export type Department = components["schemas"]["Department"];
export type DegreeCourse = components["schemas"]["DegreeCourse"];
export type InfoSheet = components["schemas"]["InfoSheet"];
export type StudentOffice = components["schemas"]["StudentOffice"];

/** Load every university of the index, with its essential data. */
export function loadUniversities(
  baseUrl: string,
  fetchFunction?: FetchFunction,
): Promise<BackendResult<UniversitySummary[]>> {
  return fetchFromBackend(
    baseUrl,
    (client, signal) => client.GET("/v1/universities", { signal }),
    fetchFunction,
  );
}

/** Load one university, with its departments, courses and contacts. */
export function loadUniversity(
  baseUrl: string,
  universityId: string,
  fetchFunction?: FetchFunction,
): Promise<BackendResult<University>> {
  return fetchFromBackend(
    baseUrl,
    (client, signal) =>
      client.GET("/v1/universities/{university_id}", {
        params: { path: { university_id: universityId } },
        signal,
      }),
    fetchFunction,
  );
}
