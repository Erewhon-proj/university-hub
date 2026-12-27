import { createApiClient, type ApiClient } from "./client";

/**
 * How long a request may take before the backend counts as not answering, unless the call
 * gives its own limit. Without a limit, a dead backend on a phone could leave a screen loading
 * for minutes.
 */
export const REQUEST_TIMEOUT_MS = 10_000;

/**
 * The result of every load: data from a backend, sample data marked "demo", or an error.
 * Screens switch on `source` and never choose where data comes from.
 */
export type DataResult<T> =
  { source: "backend"; data: T } | { source: "demo"; data: T } | { source: "error" };

/** A load that can only reach a backend: it never gives sample data. */
export type BackendResult<T> = Exclude<DataResult<T>, { source: "demo" }>;

/**
 * One call to the backend, such as `client.GET("/v1/universities", { signal })`.
 * openapi-fetch gives `data` only for a 2xx answer.
 */
export type BackendCall<T> = (client: ApiClient, signal: AbortSignal) => Promise<{ data?: T }>;

/** Replaces the global `fetch`, so tests never reach the network. */
export type FetchFunction = (request: Request) => Promise<Response>;

/**
 * Run one call to the backend at `baseUrl`, stopping it after `timeoutMs`.
 * A longer limit suits an answer the backend may first have to fetch from a slow site, such as
 * the subjects of a degree course, which the site asks to download with a delay.
 * Every failure gives the error result: no answer in time, a network failure,
 * a status that is not 2xx, or a body that is not JSON.
 */
export async function fetchFromBackend<T>(
  baseUrl: string,
  call: BackendCall<T>,
  fetchFunction?: FetchFunction,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<BackendResult<T>> {
  const client = createApiClient(baseUrl, fetchFunction);
  // Aborting the request makes the call reject, which ends in the catch below.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const { data } = await call(client, controller.signal);
    // No data means the backend answered with an error status.
    if (data === undefined) {
      return { source: "error" };
    }
    return { source: "backend", data };
  } catch {
    // The network failed, the time ran out, or the body was not JSON.
    return { source: "error" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Load the data of a university's own backend, such as its news or channels.
 * The rule: a university without a backend gets the sample data, marked "demo".
 * A university with a backend gets its data, or the error if it fails: never the sample data.
 * `timeoutMs` is the limit of the request, `REQUEST_TIMEOUT_MS` when it is not given.
 */
export async function loadCommunityData<T>(
  backend: string | null,
  call: BackendCall<T>,
  sample: T,
  fetchFunction?: FetchFunction,
  timeoutMs?: number,
): Promise<DataResult<T>> {
  if (backend === null) {
    return { source: "demo", data: sample };
  }
  return fetchFromBackend(backend, call, fetchFunction, timeoutMs);
}
