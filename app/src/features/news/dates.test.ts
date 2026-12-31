import {
  dayAndMonth,
  dayUnlessToday,
  fullDay,
  localDayOf,
  monthName,
  periodSummary,
  publishedDay,
  shortDay,
  timeOfDay,
  weekdayNames,
} from "./dates";
import type { Period } from "./periods";

const periodTexts = { periodShort: { last7: "7 gg", last30: "30 gg" } };

describe("day names", () => {
  it.each([
    ["it", "5 dic"],
    ["en", "Dec 5"],
  ] as const)("writes a day in short in %s", (language, expected) => {
    // act
    const text = shortDay("2026-12-05", language);

    // assert
    expect(text).toBe(expected);
  });

  it("writes a day in full for screen readers", () => {
    // act
    const text = fullDay("2026-12-05", "it");

    // assert
    expect(text).toBe("sabato 5 dicembre 2026");
  });

  it("names a month with its year", () => {
    // act
    const text = monthName(2026, 11, "en");

    // assert
    expect(text).toBe("December 2026");
  });

  it("names the days of the week from Monday", () => {
    // act
    const names = weekdayNames("en");

    // assert
    expect(names).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
  });

  it("writes the day of publication with its year", () => {
    // act
    const text = publishedDay(new Date(2026, 11, 5, 23, 30).toISOString(), "it");

    // assert
    expect(text).toBe("5 dic 2026");
  });

  it("writes the hour and minute on the phone", () => {
    // act
    const text = timeOfDay(new Date(2026, 11, 30, 8, 5).toISOString(), "it");

    // assert
    expect(text).toBe("08:05");
  });
});

describe("the day of a moment", () => {
  const moment = new Date(2026, 11, 5, 23, 30).toISOString();

  it("gives the local day", () => {
    // act
    const day = localDayOf(moment);

    // assert
    expect(day).toBe("2026-12-05");
  });

  it.each([
    ["it", ["5", "dic"]],
    ["en", ["5", "Dec"]],
  ] as const)("gives the day and the short month in %s", (language, expected) => {
    // act
    const parts = dayAndMonth(moment, language);

    // assert
    expect(parts).toEqual(expected);
  });

  it.each([
    ["the same day", new Date(2026, 11, 5, 8, 0), null],
    ["the next day", new Date(2026, 11, 6, 0, 10), "5 dic"],
  ])("is written only when it is not today: %s", (_case, now, written) => {
    // act
    const day = dayUnlessToday(moment, now, "it");

    // assert
    expect(day).toBe(written);
  });
});

describe("periodSummary", () => {
  it.each<[string, Period, string | null]>([
    ["every news item counts", { kind: "all" }, null],
    ["the last 7 days count", { kind: "lastDays", days: 7 }, "7 gg"],
    ["the last 30 days count", { kind: "lastDays", days: 30 }, "30 gg"],
    ["a range is chosen", { kind: "range", from: "2026-12-01", to: "2026-12-05" }, "1 dic – 5 dic"],
    [
      "a reversed range is chosen",
      { kind: "range", from: "2026-12-05", to: "2026-12-01" },
      "1 dic – 5 dic",
    ],
    ["a single day is chosen", { kind: "range", from: "2026-12-05", to: "2026-12-05" }, "5 dic"],
  ])("sums up the period when %s", (_, period, expected) => {
    // act
    const text = periodSummary(period, periodTexts, "it");

    // assert
    expect(text).toBe(expected);
  });
});
