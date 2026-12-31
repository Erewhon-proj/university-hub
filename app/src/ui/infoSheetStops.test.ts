import {
  clampShare,
  nextStop,
  settleShare,
  showsDetails,
  type InfoSheetStop,
} from "./infoSheetStops";

describe("clampShare", () => {
  it.each([
    [-0.2, 0],
    [0.4, 0.4],
    [0.9, 0.75],
  ])("keeps %d as %d", (share, expected) => {
    // act
    const clamped = clampShare(share);

    // assert
    expect(clamped).toBe(expected);
  });
});

describe("settleShare", () => {
  it.each<[string, number, number, InfoSheetStop | "closed"]>([
    ["a fling down from a quarter", 0.3, 1, 0.5],
    ["a fling down past the last stop", 0.75, 1, 0.75],
    ["a fling up from half", 0.45, -1, 0.25],
    ["a fling up from the first stop", 0.2, -1, "closed"],
    ["a slow release near half", 0.55, 0, 0.5],
    ["a slow release near three quarters", 0.7, 0.2, 0.75],
    ["a slow release near a quarter", 0.2, -0.2, 0.25],
    ["a slow release near the top", 0.1, 0, "closed"],
  ])("sends %s to %s", (_case, share, velocity, expected) => {
    // act
    const settled = settleShare(share, velocity);

    // assert
    expect(settled).toBe(expected);
  });
});

describe("nextStop", () => {
  it.each<[InfoSheetStop, InfoSheetStop]>([
    [0.25, 0.5],
    [0.5, 0.75],
    [0.75, 0.75],
  ])("goes from %d to %d", (stop, expected) => {
    // act
    const next = nextStop(stop);

    // assert
    expect(next).toBe(expected);
  });
});

describe("showsDetails", () => {
  it.each<[InfoSheetStop, boolean]>([
    [0.25, false],
    [0.5, true],
    [0.75, true],
  ])("at %d is %s", (stop, expected) => {
    // act
    const shown = showsDetails(stop);

    // assert
    expect(shown).toBe(expected);
  });
});
