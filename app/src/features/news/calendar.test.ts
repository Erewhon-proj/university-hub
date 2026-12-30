import { addMonths, isInRange, monthGrid, monthOf, rangeAfterTap, type DayRange } from "./calendar";

describe("monthGrid", () => {
  it("starts a month that begins on Monday with no padding", () => {
    // act (June 2026 begins on a Monday)
    const weeks = monthGrid({ year: 2026, month: 5 });

    // assert
    expect(weeks[0]).toEqual([
      "2026-06-01",
      "2026-06-02",
      "2026-06-03",
      "2026-06-04",
      "2026-06-05",
      "2026-06-06",
      "2026-06-07",
    ]);
    expect(weeks).toHaveLength(5);
    expect(weeks[4]).toEqual(["2026-06-29", "2026-06-30", null, null, null, null, null]);
  });

  it("pads a month that begins on Sunday with six empty days", () => {
    // act (November 2026 begins on a Sunday)
    const [first] = monthGrid({ year: 2026, month: 10 });

    // assert
    expect(first).toEqual([null, null, null, null, null, null, "2026-11-01"]);
  });
});

describe("months", () => {
  it("moves across the end of a year in both directions", () => {
    // act
    const next = addMonths({ year: 2026, month: 11 }, 1);
    const previous = addMonths({ year: 2026, month: 0 }, -1);

    // assert
    expect(next).toEqual({ year: 2027, month: 0 });
    expect(previous).toEqual({ year: 2025, month: 11 });
  });

  it("gives the month of a moment", () => {
    // act
    const month = monthOf(new Date(2026, 11, 30));

    // assert
    expect(month).toEqual({ year: 2026, month: 11 });
  });
});

describe("rangeAfterTap", () => {
  const EMPTY: DayRange = { from: null, to: null };

  it.each<[string, DayRange, string, DayRange]>([
    ["the first tap picks the first day", EMPTY, "2026-12-10", { from: "2026-12-10", to: null }],
    [
      "the second tap picks the last day",
      { from: "2026-12-10", to: null },
      "2026-12-12",
      { from: "2026-12-10", to: "2026-12-12" },
    ],
    [
      "a second tap before the first day swaps them",
      { from: "2026-12-10", to: null },
      "2026-12-08",
      { from: "2026-12-08", to: "2026-12-10" },
    ],
    [
      "a third tap starts again",
      { from: "2026-12-10", to: "2026-12-12" },
      "2026-12-20",
      { from: "2026-12-20", to: null },
    ],
  ])("%s", (_case, range, day, expected) => {
    // act
    const next = rangeAfterTap(range, day);

    // assert
    expect(next).toEqual(expected);
  });
});

describe("isInRange", () => {
  it.each<[string, DayRange, string, boolean]>([
    ["no day is picked", { from: null, to: null }, "2026-12-05", false],
    ["the day is the first one, still alone", { from: "2026-12-05", to: null }, "2026-12-05", true],
    ["another day, the last still missing", { from: "2026-12-05", to: null }, "2026-12-06", false],
    ["the day is inside", { from: "2026-12-05", to: "2026-12-09" }, "2026-12-07", true],
    ["the day is the last one", { from: "2026-12-05", to: "2026-12-09" }, "2026-12-09", true],
    ["the day is after", { from: "2026-12-05", to: "2026-12-09" }, "2026-12-10", false],
  ])("answers when %s", (_, range, day, expected) => {
    // act
    const inside = isInRange(range, day);

    // assert
    expect(inside).toBe(expected);
  });
});
