import { createApiClient, type ApiClient } from "./client";

/**
 * How long a request may take before the backend counts as not answering, unless the call
 * gives its own limit. Without a limit, a dead backend on a phone could leave a screen loading
 * for minutes.
 */
export const REQUEST_TIMEOUT_MS = 10_000;

/**
 * The result of every load: data from a backend, sample data marked "demo", the copy kept on the
 * device from an earlier answer, when the backend does not answer now, or an error.
 * Screens switch on `source` and never choose where data comes from.
 */
export type DataResult<T> =
  | { source: "backend"; data: T }
  | { source: "demo"; data: T }
  /**
   * `savedAt` is when the backend gave the copy, as an ISO 8601 time. `checking` is set while the
   * copy stands in for an answer of the backend that has not come yet: the backend may still answer.
   */
  | { source: "saved"; data: T; savedAt: string; checking?: true }
  /**
   * `answered` is set when the backend itself answered with an error, a 4xx status such as an
   * unknown department: it is reachable. A 5xx status may come from a proxy in front of a backend
   * that is down, so it is not an answer of the backend.
   */
  | { source: "error"; answered?: true };

/** A load that can only reach a backend: it never gives sample data or a saved copy. */
export type BackendResult<T> = Extract<DataResult<T>, { source: "backend" | "error" }>;

/**
 * One call to the backend, such as `client.GET("/v1/universities", { signal })`.
 * openapi-fetch gives `data` only for a 2xx answer, and the `response` with its status.
 */
export type BackendCall<T> = (
  client: ApiClient,
  signal: AbortSignal,
) => Promise<{ data?: T; response?: Response }>;

/** Whether a status without data is an answer of the backend itself: a 4xx, never a 5xx. */
export function isAnswerOfTheBackend(status: number): boolean {
  return status >= 400 && status < 500;
}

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
    const { data, response } = await call(client, controller.signal);
    // No data means an error status, from the backend or from a proxy in front of it.
    if (data === undefined) {
      return response !== undefined && isAnswerOfTheBackend(response.status)
        ? { source: "error", answered: true }
        : { source: "error" };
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
