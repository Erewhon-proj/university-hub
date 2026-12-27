/**
 * Fake `fetch` functions that stand in for a backend in tests, so no test reaches the network.
 * Each is a Jest mock, so a test can read the request it got: `mock.calls[0][0].url`.
 */

type FakeFetch = jest.Mock<Promise<Response>, [Request]>;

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
