import { answering, neverAnswering } from "../../testing/fakeBackend";
import { sampleCatalogue } from "../../testing/sampleSubjects";
import { REQUEST_TIMEOUT_MS } from "./dataSource";
import { loadSubjects, SUBJECTS_TIMEOUT_MS } from "./subjects";

describe("loadSubjects", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("gives the catalogue of the course with the given id", async () => {
    // arrange
    const fakeFetch = answering(sampleCatalogue);

    // act
    const result = await loadSubjects("http://hub.test", "l-01", fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: sampleCatalogue });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    expect(fakeFetch.mock.calls[0][0].url).toBe("http://hub.test/v1/degree-courses/l-01/subjects");
  });

  it("gives the error for a course without a catalogue", async () => {
    // arrange
    const fakeFetch = answering({ detail: "Unknown degree course: l-99" }, 404);

    // act
    const result = await loadSubjects("http://hub.test", "l-99", fakeFetch);

    // assert
    expect(result).toEqual({ source: "error", answered: true });
  });

  it("waits longer than the other requests, then gives the error", async () => {
    // arrange
    jest.useFakeTimers();
    let result: unknown = "pending";
    void loadSubjects("http://hub.test", "l-01", neverAnswering()).then(
      (value) => (result = value),
    );

    // act
    await jest.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    const afterDefaultLimit = result;
    await jest.advanceTimersByTimeAsync(SUBJECTS_TIMEOUT_MS - REQUEST_TIMEOUT_MS);

    // assert
    expect(afterDefaultLimit).toBe("pending");
    expect(result).toEqual({ source: "error" });
  });
});
