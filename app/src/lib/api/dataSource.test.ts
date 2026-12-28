import { answering, failingNetwork, neverAnswering } from "../../testing/fakeBackend";
import {
  fetchFromBackend,
  REQUEST_TIMEOUT_MS,
  type BackendCall,
  loadCommunityData,
} from "./dataSource";

type Health = { status: string };

/** The call used by these tests: the health of the backend. */
const readHealth: BackendCall<Health> = (client, signal) => client.GET("/health", { signal });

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

  it.each([
    ["answers 500", answering({ detail: "Internal error" }, 500)],
    ["answers 404", answering({ detail: "Not found" }, 404)],
    [
      "answers with a body that is not JSON",
      jest.fn(
        async (_request: Request) =>
          new Response("not json", { headers: { "Content-Type": "application/json" } }),
      ),
    ],
    ["cannot be reached", failingNetwork()],
  ])("gives the error when the backend %s", async (_case, fakeFetch) => {
    // act
    const result = await fetchFromBackend("http://hub.test", readHealth, fakeFetch);

    // assert
    expect(result).toEqual({ source: "error" });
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
