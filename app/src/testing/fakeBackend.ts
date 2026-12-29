/**
 * Fake `fetch` functions that stand in for a backend in tests, so no test reaches the network.
 * Each is a Jest mock, so a test can read the request it got: `mock.calls[0][0].url`.
 */

export type FakeFetch = jest.Mock<Promise<Response>, [Request]>;

/** A backend that answers with `body` as JSON and the given status. */
export function answering(body: unknown, status = 200): FakeFetch {
  return jest.fn(
    async (_request: Request) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
      }),
  );
}

/** A backend that answers each path with its own body as JSON, and 404 for any other path. */
export function answeringPaths(bodies: Record<string, unknown>): FakeFetch {
  return jest.fn(async (request: Request) => {
    const body = bodies[new URL(request.url).pathname];
    return body === undefined
      ? Response.json({ detail: "Not found" }, { status: 404 })
      : Response.json(body);
  });
}

/**
 * Puts a fake backend in place of the global `fetch`, for screens that load their own data.
 * `jest.restoreAllMocks()` takes it away.
 */
export function replaceGlobalFetch(fakeFetch: FakeFetch): void {
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation((input, init) => fakeFetch(new Request(input, init)));
}

/** A backend that never answers: the request ends only when the app gives up on it. */
export function neverAnswering(): FakeFetch {
  return jest.fn(
    (request: Request) =>
      new Promise<Response>((_resolve, reject) => {
        request.signal.addEventListener("abort", () => reject(request.signal.reason));
      }),
  );
}

/** A network that fails, as `fetch` does when the address cannot be reached. */
export function failingNetwork(): FakeFetch {
  return jest.fn(async (_request: Request): Promise<Response> => {
    throw new TypeError("Network request failed");
  });
}
