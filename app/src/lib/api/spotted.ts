/**
 * The posts of the Spotted channels of a department and of its university. They come from the
 * university's own backend, which reads them from the public pages of the channels on Telegram.
 */
import { loadCommunityData, type DataResult, type FetchFunction } from "./dataSource";
import type { components } from "./schema";

export type SpottedFeed = components["schemas"]["SpottedFeed"];
export type SpottedPost = components["schemas"]["SpottedPost"];
export type SpottedChannel = components["schemas"]["SpottedChannel"];
export type SpottedMedia = components["schemas"]["SpottedMedia"];

/**
 * What a university without a backend gets, marked "demo": no posts and no channels, because an
 * invented Telegram address could belong to a real account.
 */
export const EMPTY_SPOTTED: SpottedFeed = { channels: [], posts: [], collectedAt: null };

/**
 * Load the Spotted channels of a department and of its university, with their posts.
 * `backend` is null for a university without a backend. A department the backend does not know
 * is an error.
 */
export function loadSpotted(
  backend: string | null,
  departmentId: string,
  fetchFunction?: FetchFunction,
): Promise<DataResult<SpottedFeed>> {
  return loadCommunityData(
    backend,
    (client, signal) =>
      client.GET("/v1/departments/{department_id}/spotted", {
        params: { path: { department_id: departmentId } },
        signal,
      }),
    EMPTY_SPOTTED,
    fetchFunction,
  );
}
