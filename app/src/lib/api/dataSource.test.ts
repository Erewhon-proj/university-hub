import { answering, failingNetwork, neverAnswering } from "../../testing/fakeBackend";
import {
  fetchFromBackend,
  isAnswerOfTheBackend,
  REQUEST_TIMEOUT_MS,
  type BackendCall,
  loadCommunityData,
} from "./dataSource";

type Health = { status: string };

/** The call used by these tests: the health of the backend. */
const readHealth: BackendCall<Health> = (client, signal) => client.GET("/health", { signal });

describe("isAnswerOfTheBackend", () => {
  it.each([
    [399, false],
    [400, true],
    [404, true],
    [499, true],
    [500, false],
    [502, false],
  ])("tells whether status %d is an answer of the backend", (status, expected) => {
    // act
    const answered = isAnswerOfTheBackend(status);

    // assert
    expect(answered).toBe(expected);
  });
});

describe("fetchFromBackend", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("gives the data of a backend that answers", async () => {
    // arrange
    const fakeFetch = answering({ status: "ok" });

    // act
    const result = await fetchFromBackend("http://hub.test", readHealth, fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: { status: "ok" } });
  });

  // A 4xx comes from the backend itself, which is reachable. A 5xx may come from a proxy in front
  // of a backend that is down, and an unreadable answer may not come from the backend at all.
  it.each([
    ["answers 500", answering({ detail: "Internal error" }, 500), { source: "error" }],
    ["is behind a proxy that answers 502", answering("Bad Gateway", 502), { source: "error" }],
    ["is behind a proxy that answers 503", answering("Unavailable", 503), { source: "error" }],
    ["answers 422", answering({ detail: "Invalid" }, 422), { source: "error", answered: true }],
    ["answers 404", answering({ detail: "Not found" }, 404), { source: "error", answered: true }],
    [
      "answers with a body that is not JSON",
      jest.fn(
        async (_request: Request) =>
          new Response("not json", { headers: { "Content-Type": "application/json" } }),
      ),
      { source: "error" },
    ],
    ["cannot be reached", failingNetwork(), { source: "error" }],
  ])("gives the error when the backend %s", async (_case, fakeFetch, expected) => {
    // act
    const result = await fetchFromBackend("http://hub.test", readHealth, fakeFetch);

    // assert
    expect(result).toEqual(expected);
  });

  it("gives the error when the backend does not answer in time", async () => {
    // arrange
    jest.useFakeTimers();
    const loading = fetchFromBackend("http://hub.test", readHealth, neverAnswering());

    // act
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);

    // assert
    await expect(loading).resolves.toEqual({ source: "error" });
  });

  it("waits for the limit the call gives, not the default one", async () => {
    // arrange
    jest.useFakeTimers();
    const longerLimit = 2 * REQUEST_TIMEOUT_MS;
    let result: unknown = "pending";
    void fetchFromBackend("http://hub.test", readHealth, neverAnswering(), longerLimit).then(
      (value) => (result = value),
    );

    // act
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    const afterDefaultLimit = result;
    await jest.advanceTimersByTimeAsync(longerLimit - REQUEST_TIMEOUT_MS);

    // assert
    expect(afterDefaultLimit).toBe("pending");
    expect(result).toEqual({ source: "error" });
  });
});

describe("loadCommunityData", () => {
  const sample: Health = { status: "demo" };

  it.each([
    [
      "a backend that answers",
      "http://hub.test",
      answering({ status: "ok" }),
      { source: "backend", data: { status: "ok" } },
      1,
    ],
    ["no backend", null, answering({ status: "ok" }), { source: "demo", data: sample }, 0],
    ["a backend that fails", "http://hub.test", failingNetwork(), { source: "error" }, 1],
  ])("gives the response for %s", async (_case, backend, fakeFetch, expected, calls) => {
    // act
    const result = await loadCommunityData(backend, readHealth, sample, fakeFetch);

    // assert
    expect(result).toEqual(expected);
    expect(fakeFetch).toHaveBeenCalledTimes(calls);
  });
});
