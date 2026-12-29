import { DEFAULT_COVER, JPEG_DATA_PREFIX, type CoverState } from "../../cover/cover";
import { fakeStore } from "../../testing/fakeStore";
import { COVER_KEY, loadCover, saveCover } from "./coverStorage";
import type { KeyValueStore } from "./keyValueStore";

/** A store whose reading fails, as on a browser that blocks local storage. */
function unreadableStore(): KeyValueStore {
  return {
    ...fakeStore(),
    getItem: () => Promise.reject(new Error("storage is blocked")),
  };
}

describe("loadCover and saveCover", () => {
  it("gives back the cover it saved, with the own image", async () => {
    // arrange
    const store = fakeStore();
    const cover: CoverState = { choice: "own", image: `${JPEG_DATA_PREFIX}AAAA` };

    // act
    await saveCover(store, cover);
    const loaded = await loadCover(store);

    // assert
    expect(loaded).toEqual(cover);
    expect(store.saved.has(COVER_KEY)).toBe(true);
  });

  it.each([
    ["nothing is stored", fakeStore],
    ["the store cannot be read", unreadableStore],
  ])("gives the default cover when %s", async (_case, makeStore) => {
    // arrange
    const store = makeStore();

    // act
    const loaded = await loadCover(store);

    // assert
    expect(loaded).toEqual(DEFAULT_COVER);
  });
});
