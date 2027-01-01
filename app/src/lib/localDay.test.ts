import { localDay } from "./localDay";

describe("localDay", () => {
  it("writes the local day with two digits for month and day", () => {
    // arrange
    // A moment on the clock of the device, so the test holds in any time zone.
    const lateEvening = new Date(2026, 0, 5, 23, 30);

    // act
    const day = localDay(lateEvening);

    // assert
    expect(day).toBe("2026-01-05");
  });
});
