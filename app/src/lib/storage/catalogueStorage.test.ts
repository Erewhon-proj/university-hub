import { fakeStore } from "../../testing/fakeStore";
import {
  BAR_KEY,
  FAVOURITE_CHANNELS_KEY,
  FAVOURITES_KEY,
  loadStoredCatalogue,
  parseBar,
  parseFavourites,
  parseServiceView,
  saveBar,
  saveFavouriteChannels,
  saveFavourites,
  saveServiceView,
  SERVICE_VIEW_KEY,
} from "./catalogueStorage";

describe("parseFavourites", () => {
  it.each([
    ["a list of ids", ["news", "maps"], ["news", "maps"]],
    ["a list with something else", ["news", 3], []],
    ["not a list", "news", []],
    ["nothing", null, []],
  ])("reads %s", (_case, raw, expected) => {
    // act
    const favourites = parseFavourites(raw);

    // assert
    expect(favourites).toEqual(expected);
  });
});

describe("parseServiceView", () => {
  it.each([
    ["list", "list"],
    ["grid", "grid"],
    ["table", "list"],
    [3, "list"],
  ])("reads %p as %p", (raw, expected) => {
    // act
    const view = parseServiceView(raw);

    // assert
    expect(view).toBe(expected);
  });
});

describe("parseBar", () => {
  it.each([
    ["a list of places", ["module:news"], ["module:news"]],
    ["an empty list", [], []],
    ["a list with something else", ["module:news", {}], null],
    ["not a list", { places: [] }, null],
  ])("reads %s", (_case, raw, expected) => {
    // act
    const bar = parseBar(raw);

    // assert
    expect(bar).toEqual(expected);
  });
});

describe("loadStoredCatalogue", () => {
  it("gives the defaults when nothing is stored", async () => {
    // arrange
    const store = fakeStore();

    // act
    const stored = await loadStoredCatalogue(store);

    // assert
    expect(stored).toEqual({ favourites: [], favouriteChannels: [], view: "list", bar: null });
  });

  it("gives back what was saved", async () => {
    // arrange
    const store = fakeStore();
    await saveFavourites(store, ["dmi-bot"]);
    await saveFavouriteChannels(store, ["notices"]);
    await saveServiceView(store, "grid");
    await saveBar(store, ["module:booklet", "service:dmi-bot"]);

    // act
    const stored = await loadStoredCatalogue(store);

    // assert
    expect(stored).toEqual({
      favourites: ["dmi-bot"],
      favouriteChannels: ["notices"],
      view: "grid",
      bar: ["module:booklet", "service:dmi-bot"],
    });
    expect([...store.saved.keys()].sort()).toEqual([
      BAR_KEY,
      FAVOURITE_CHANNELS_KEY,
      FAVOURITES_KEY,
      SERVICE_VIEW_KEY,
    ]);
  });
});
