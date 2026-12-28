import { render, screen } from "@testing-library/react-native";

import { JPEG_DATA_PREFIX, type CoverState } from "./cover";
import { CoverPicture } from "./CoverPicture";

const ownImage = `${JPEG_DATA_PREFIX}AAAA`;

// The pictures are decoration, hidden from screen readers: the queries must include them.
const hidden = { includeHiddenElements: true };

describe("CoverPicture", () => {
  it("shows the own image", async () => {
    // act
    await render(<CoverPicture cover={{ choice: "own", image: ownImage }} />);

    // assert
    expect(screen.getByTestId("cover-image", hidden).props.source).toEqual({ uri: ownImage });
  });

  it.each<[string, CoverState, string]>([
    ["a bundled cover", { choice: "city", image: ownImage }, "cover-art-city"],
    [
      "the neutral cover when the own image is missing",
      { choice: "own", image: null },
      "cover-art-neutral",
    ],
  ])("draws %s", async (_case, cover, testId) => {
    // act
    await render(<CoverPicture cover={cover} />);

    // assert
    expect(screen.getByTestId(testId, hidden)).toBeTruthy();
    expect(screen.queryByTestId("cover-image", hidden)).toBeNull();
  });

  it.each<[string, number | undefined, object]>([
    ["has the 16:9 shape", undefined, { aspectRatio: 16 / 9 }],
    ["has the height it is given", 348, { height: 348 }],
  ])("%s", async (_case, height, expected) => {
    // act
    await render(<CoverPicture cover={{ choice: "sea", image: null }} height={height} />);

    // assert
    const frame = screen.getByTestId("cover-art-sea", hidden).parent;
    expect(frame).toHaveStyle(expected);
  });
});
