import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import { COVER_KEY } from "../lib/storage/coverStorage";
import { fakeStore, type FakeStore } from "../testing/fakeStore";
import { withCover } from "../testing/withCover";
import { JPEG_DATA_PREFIX } from "./cover";
import { useCover } from "./CoverContext";

const ownImage = `${JPEG_DATA_PREFIX}AAAA`;

/** Shows the cover, and has one button to choose Mare and one to set an own image. */
function CoverProbe() {
  const { cover, chooseCover, setOwnImage } = useCover();
  return (
    <>
      <Text>{`${cover.choice} ${cover.image === null ? "no image" : "image"}`}</Text>
      <Pressable role="button" aria-label="sea" onPress={() => chooseCover("sea")} />
      <Pressable role="button" aria-label="own" onPress={() => setOwnImage(ownImage)} />
    </>
  );
}

describe("CoverProvider", () => {
  it("shows a chosen cover at once and stores it", async () => {
    // arrange
    const store = fakeStore();
    await render(withCover(<CoverProbe />, {}, store));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "sea" }));

    // assert
    expect(screen.getByText("sea no image")).toBeTruthy();
    expect(JSON.parse(store.saved.get(COVER_KEY) ?? "{}")).toEqual({ choice: "sea", image: null });
  });

  it("keeps the own image when a bundled cover is chosen after it", async () => {
    // arrange
    await render(withCover(<CoverProbe />));
    await fireEvent.press(screen.getByRole("button", { name: "own" }));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "sea" }));

    // assert
    expect(screen.getByText("sea image")).toBeTruthy();
  });

  it("keeps a change on screen when storing it fails", async () => {
    // arrange
    const store: FakeStore = {
      ...fakeStore(),
      setItem: () => Promise.reject(new Error("storage is full")),
    };
    await render(withCover(<CoverProbe />, {}, store));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "own" }));

    // assert
    expect(screen.getByText("own image")).toBeTruthy();
  });
});
