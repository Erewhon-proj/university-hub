import {
  centerCrop,
  coverHeight,
  DEFAULT_COVER,
  JPEG_DATA_PREFIX,
  parseCover,
  shownCover,
  type CoverState,
} from "./cover";

const ownImage = `${JPEG_DATA_PREFIX}AAAA`;

describe("centerCrop", () => {
  it.each([
    [
      "a wide image loses its sides",
      4000,
      1000,
      { originX: 1111, originY: 0, width: 1778, height: 1000 },
    ],
    [
      "a tall image loses its top and bottom",
      1000,
      4000,
      { originX: 0, originY: 1718, width: 1000, height: 563 },
    ],
    [
      "an image already 16:9 stays whole",
      1920,
      1080,
      { originX: 0, originY: 0, width: 1920, height: 1080 },
    ],
    [
      "a square image loses its top and bottom",
      900,
      900,
      { originX: 0, originY: 197, width: 900, height: 506 },
    ],
  ])("keeps the centre: %s", (_case, width, height, expected) => {
    // act
    const rect = centerCrop(width, height);

    // assert
    expect(rect).toEqual(expected);
  });
});

describe("parseCover", () => {
  it.each<[string, unknown, CoverState]>([
    ["the default for something that is not an object", "sea", DEFAULT_COVER],
    ["the default choice for an unknown one", { choice: "moon", image: null }, DEFAULT_COVER],
    ["an own image", { choice: "own", image: ownImage }, { choice: "own", image: ownImage }],
    [
      "no image for one that is not a JPEG data URI",
      { choice: "city", image: "http://hub.test/cover.jpg" },
      { choice: "city", image: null },
    ],
  ])("gives %s", (_case, raw, expected) => {
    // act
    const cover = parseCover(raw);

    // assert
    expect(cover).toEqual(expected);
  });
});

describe("shownCover", () => {
  it.each<[string, CoverState, ReturnType<typeof shownCover>]>([
    ["a bundled cover", { choice: "hills", image: ownImage }, { kind: "bundled", cover: "hills" }],
    ["the own image", { choice: "own", image: ownImage }, { kind: "own", image: ownImage }],
    [
      "the neutral cover when the own image is missing",
      { choice: "own", image: null },
      { kind: "bundled", cover: "neutral" },
    ],
  ])("shows %s", (_case, state, expected) => {
    // act
    const shown = shownCover(state);

    // assert
    expect(shown).toEqual(expected);
  });
});

describe("coverHeight", () => {
  it.each([
    ["keeps the 16:9 shape on a phone", 390, 844, 219],
    ["keeps the 16:9 shape on a tablet held upright", 800, 1280, 450],
    ["stops at 40% of the height on a wide screen", 1905, 870, 348],
  ])("%s", (_case, width, height, expected) => {
    // act
    const result = coverHeight(width, height);

    // assert
    expect(result).toBe(expected);
  });
});
