import { fireEvent, render, screen } from "@testing-library/react-native";

import { JPEG_DATA_PREFIX } from "../../cover/cover";
import { pickCoverImage, type PickResult } from "../../lib/image/pickCoverImage";
import { COVER_KEY } from "../../lib/storage/coverStorage";
import { fakeStore } from "../../testing/fakeStore";
import { withCover } from "../../testing/withCover";
import { CoverChoices } from "./CoverChoices";

jest.mock("../../lib/image/pickCoverImage", () => ({ pickCoverImage: jest.fn() }));

const pickImage = jest.mocked(pickCoverImage);
const ownImage = `${JPEG_DATA_PREFIX}AAAA`;

describe("CoverChoices", () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it("offers the bundled covers, with the neutral one chosen", async () => {
    // act
    await render(withCover(<CoverChoices />));

    // assert
    expect(screen.getAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: "Neutra", checked: true })).toBeTruthy();
  });

  it("chooses a cover and stores it", async () => {
    // arrange
    const store = fakeStore();
    await render(withCover(<CoverChoices />, {}, store));

    // act
    await fireEvent.press(screen.getByRole("radio", { name: "Mare" }));

    // assert
    expect(screen.getByRole("radio", { name: "Mare", checked: true })).toBeTruthy();
    expect(JSON.parse(store.saved.get(COVER_KEY) ?? "{}")).toEqual({ choice: "sea", image: null });
  });

  it.each<[string, PickResult, string, boolean]>([
    [
      "adds the picked image, chosen",
      { kind: "picked", image: ownImage },
      "La tua immagine",
      false,
    ],
    ["keeps the cover when the picker is closed", { kind: "cancelled" }, "Neutra", false],
    ["says so and keeps the cover when the image fails", { kind: "failed" }, "Neutra", true],
  ])("%s", async (_case, result, checkedName, showsError) => {
    // arrange
    pickImage.mockResolvedValue(result);
    await render(withCover(<CoverChoices />));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Scegli un'immagine" }));

    // assert
    expect(screen.getByRole("radio", { name: checkedName, checked: true })).toBeTruthy();
    expect(screen.queryByRole("alert") !== null).toBe(showsError);
  });
});
