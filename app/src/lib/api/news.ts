/**
 * The news of a department and of its university. They come from the university's own backend,
 * or are sample data marked "demo" for a university without one.
 */
import { loadCommunityData, type DataResult, type FetchFunction } from "./dataSource";
import type { components } from "./schema";

export type NewsFeed = components["schemas"]["NewsFeed"];
export type NewsItem = components["schemas"]["NewsItem"];
export type NewsLink = components["schemas"]["NewsLink"];
export type NewsType = components["schemas"]["NewsType"];

/**
 * Load the news of a department and of its university. `backend` is null for a university
 * without a backend, which gets `sample`. A department the backend does not know is an error.
 */
export function loadNews(
  backend: string | null,
  departmentId: string,
  sample: NewsFeed,
  fetchFunction?: FetchFunction,
): Promise<DataResult<NewsFeed>> {
  return loadCommunityData(
    backend,
    (client, signal) =>
      client.GET("/v1/departments/{department_id}/news", {
        params: { path: { department_id: departmentId } },
        signal,
      }),
    sample,
    fetchFunction,
  );
}
