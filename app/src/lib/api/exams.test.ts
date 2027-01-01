import { answering, neverAnswering } from "../../testing/fakeBackend";
import { sampleCalendar } from "../../testing/sampleExams";
import { EXAMS_TIMEOUT_MS, loadExams } from "./exams";

describe("loadExams", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("gives the calendar of the course, and sends only its id", async () => {
    // arrange
    const fakeFetch = answering(sampleCalendar);

    // act
    const result = await loadExams("http://hub.test", "l-01", fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: sampleCalendar });
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    const request = fakeFetch.mock.calls[0][0];
    expect(request.url).toBe("http://hub.test/v1/degree-courses/l-01/exams");
    expect(request.body ?? null).toBeNull();
  });

  it("gives the error for a course without exams", async () => {
    // arrange
    const fakeFetch = answering({ detail: "Unknown degree course: l-99" }, 404);

    // act
    const result = await loadExams("http://hub.test", "l-99", fakeFetch);

    // assert
    expect(result).toMatchObject({ source: "error" });
  });

  it("waits for the whole limit, then gives the error", async () => {
    // arrange
    jest.useFakeTimers();
    let result: unknown = "pending";
    void loadExams("http://hub.test", "l-01", neverAnswering()).then((value) => (result = value));

    // act
    await jest.advanceTimersByTimeAsync(EXAMS_TIMEOUT_MS - 1);
    const beforeTheLimit = result;
    await jest.advanceTimersByTimeAsync(1);

    // assert
    expect(beforeTheLimit).toBe("pending");
    expect(result).toMatchObject({ source: "error" });
  });
});
