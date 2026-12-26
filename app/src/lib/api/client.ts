import createClient, { type Client } from "openapi-fetch";

import type { paths } from "./schema";

/** A client of the University Hub backend, typed by the generated contract. */
export type ApiClient = Client<paths>;

/**
 * Create a client for the backend at `baseUrl`.
 * `fetchFunction` replaces the global `fetch`, so tests never reach the network.
 */
export function createApiClient(
  baseUrl: string,
  fetchFunction?: (request: Request) => Promise<Response>,
): ApiClient {
  return createClient<paths>({ baseUrl, fetch: fetchFunction });
}
