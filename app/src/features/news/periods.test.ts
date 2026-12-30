import { dateOfDay, daysBefore, localDay, passesPeriod, type Period } from "./periods";

// Local moments, so the tests hold in any time zone.
const NOW = new Date(2026, 11, 30, 10, 0);

/** An item published at a local day and hour of December 2026. */
function publishedOn(day: number, hour = 12): { publishedAt: string } {
  return { publishedAt: new Date(2026, 11, day, hour).toISOString() };
}

describe("localDay", () => {
  it("writes the local day with two digits for month and day", () => {
    // act
    const day = localDay(new Date(2026, 0, 5, 23, 30));

    // assert
    expect(day).toBe("2026-01-05");
  });

  it("counts days back across the start of a month", () => {
    // act
    const day = daysBefore(new Date(2026, 2, 2), 3);

    // assert
    expect(day).toBe("2026-02-27");
  });
});

describe("passesPeriod", () => {
  it.each<[string, Period, number, boolean]>([
    ["every item passes all time", { kind: "all" }, 1, true],
    ["the first of the last seven days passes", { kind: "lastDays", days: 7 }, 24, true],
    ["the day before the last seven fails", { kind: "lastDays", days: 7 }, 23, false],
    ["the first of the last thirty days passes", { kind: "lastDays", days: 30 }, 1, true],
    [
      "the first day of a range passes",
      { kind: "range", from: "2026-12-10", to: "2026-12-12" },
      10,
      true,
    ],
    [
      "the last day of a range passes",
      { kind: "range", from: "2026-12-10", to: "2026-12-12" },
      12,
      true,
    ],
    [
      "a day after a range fails",
      { kind: "range", from: "2026-12-10", to: "2026-12-12" },
      13,
      false,
    ],
    [
      "a reversed range is read the right way",
      { kind: "range", from: "2026-12-12", to: "2026-12-10" },
      11,
      true,
    ],
  ])("%s", (_case, period, day, expected) => {
    // act
    const passes = passesPeriod(publishedOn(day), period, NOW);

    // assert
    expect(passes).toBe(expected);
  });

  it("counts a notice of late evening on its local day", () => {
    // act
    const passes = passesPeriod(
      publishedOn(12, 23),
      { kind: "range", from: "2026-12-12", to: "2026-12-12" },
      NOW,
    );

    // assert
    expect(passes).toBe(true);
  });
});

describe("dateOfDay", () => {
  it("reads a local day as its midnight", () => {
    // act
    const moment = dateOfDay("2026-12-05");

    // assert
    expect(moment).toEqual(new Date(2026, 11, 5));
  });
});
