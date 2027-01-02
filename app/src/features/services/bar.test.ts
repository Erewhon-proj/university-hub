import { makeModuleService, makeService } from "../../testing/sampleCatalogue";
import type { AppModule } from "./catalogueRules";
import {
  barPlaces,
  dragOffset,
  nextPage,
  candidatePlaces,
  defaultPlaces,
  moveDown,
  moveUp,
  buttonLeft,
  buttonWidth,
  openButton,
  pageLeft,
  pages,
  pageShowing,
  placeButton,
  placeLeft,
  placeModule,
  placeOf,
  placeServiceId,
  storedAfterEdit,
  togglePlace,
  withoutService,
  type PlaceId,
} from "./bar";

const ALL: ReadonlySet<AppModule> = new Set(["news", "maps", "booklet", "channels"]);
const BOOKLET_ONLY: ReadonlySet<AppModule> = new Set(["booklet"]);
const bot = makeService({ id: "bot", kind: "telegram" });
const channels = makeModuleService("channels");
const news = makeModuleService("news");

describe("defaultPlaces", () => {
  it.each([
    ["every default module", ALL, ["module:news", "module:maps", "module:booklet"]],
    ["only the booklet", BOOKLET_ONLY, ["module:booklet"]],
    [
      "news and the booklet",
      new Set<AppModule>(["news", "booklet"]),
      ["module:news", "module:booklet"],
    ],
  ])("gives %s", (_case, modules, expected) => {
    // act
    const places = defaultPlaces(modules);

    // assert
    expect(places).toEqual(expected);
  });
});

describe("placeOf, placeModule and placeServiceId", () => {
  it.each([
    ["a native service", news, "module:news"],
    ["a native service of an unknown module", makeModuleService("radio"), null],
    ["a service that is not native", bot, "service:bot"],
  ])("give the place of %s", (_case, service, expected) => {
    // act
    const place = placeOf(service);

    // assert
    expect(place).toBe(expected);
  });

  it("read the module or the service of a place", () => {
    // act
    const parts = [
      placeModule("module:maps"),
      placeModule("service:bot"),
      placeServiceId("service:bot"),
      placeServiceId("module:maps"),
    ];

    // assert
    expect(parts).toEqual(["maps", null, "bot", null]);
  });
});

describe("barPlaces", () => {
  it.each<[string, string[] | null, string[], PlaceId[]]>([
    ["the defaults when never edited", null, [], ["module:news", "module:maps", "module:booklet"]],
    [
      "the stored places in order",
      ["service:bot", "module:booklet"],
      ["bot"],
      ["service:bot", "module:booklet"],
    ],
    [
      "no service that is not a favourite",
      ["service:bot", "module:booklet"],
      [],
      ["module:booklet"],
    ],
    ["no service missing from the catalogue", ["service:gone"], ["gone"], []],
    ["no native service as a service", ["service:news"], ["news"], []],
    [
      "no unknown place, and no repeat",
      ["oops", "module:radio", "module:maps", "module:maps"],
      [],
      ["module:maps"],
    ],
  ])("gives %s", (_case, stored, favourites, expected) => {
    // act
    const places = barPlaces(stored, new Set(favourites), [bot, news], ALL);

    // assert
    expect(places).toEqual(expected);
  });

  it("leaves out a module the department does not have", () => {
    // act
    const places = barPlaces(["module:news", "module:booklet"], new Set(), [], BOOKLET_ONLY);

    // assert
    expect(places).toEqual(["module:booklet"]);
  });
});

describe("candidatePlaces", () => {
  it("offers the bar, the defaults and every favourite, once each", () => {
    // arrange
    const favourites = new Set(["bot", "channels", "news"]);

    // act
    const places = candidatePlaces(["service:bot"], favourites, [bot, channels, news], ALL);

    // assert
    expect(places).toEqual([
      "service:bot",
      "module:news",
      "module:maps",
      "module:booklet",
      "module:channels",
    ]);
  });

  it("does not offer a favourite module the department does not have", () => {
    // act
    const places = candidatePlaces([], new Set(["channels"]), [channels], BOOKLET_ONLY);

    // assert
    expect(places).toEqual(["module:booklet"]);
  });
});

describe("pages", () => {
  it.each<[PlaceId[], string[][]]>([
    [[], [["edit"]]],
    [["module:news", "module:maps"], [["module:news", "module:maps", "edit"]]],
    [
      ["module:news", "module:maps", "module:booklet"],
      [["module:news", "module:maps", "module:booklet"], ["edit"]],
    ],
  ])("splits %p into pages of three ending with edit", (places, expected) => {
    // act
    const split = pages(places);

    // assert
    expect(split).toEqual(expected);
  });
});

describe("withoutService", () => {
  it.each<[string, string[] | null, Parameters<typeof withoutService>[1], string[] | null]>([
    ["takes a service away", ["service:bot", "module:booklet"], bot, ["module:booklet"]],
    ["takes a module that is not a default away", ["module:channels"], channels, []],
    ["keeps a default module", ["module:news"], news, ["module:news"]],
    ["keeps a bar never edited", null, bot, null],
    [
      "ignores a native service of an unknown module",
      ["module:booklet"],
      makeModuleService("radio"),
      ["module:booklet"],
    ],
  ])("%s", (_case, bar, service, expected) => {
    // act
    const next = withoutService(bar, service, ALL);

    // assert
    expect(next).toEqual(expected);
  });
});

describe("storedAfterEdit", () => {
  // The DMI Bot of another department is stored between news and maps, but not shown here.
  const stored = ["module:news", "service:dmi-bot", "module:maps"];
  const shown: PlaceId[] = ["module:news", "module:maps"];

  it.each<[string, string[] | null, PlaceId[], PlaceId[], string[]]>([
    [
      "keeps a hidden place in its slot when one is added",
      stored,
      shown,
      ["module:news", "module:maps", "module:booklet"],
      ["module:news", "service:dmi-bot", "module:maps", "module:booklet"],
    ],
    [
      "keeps a hidden place when the shown ones swap",
      stored,
      shown,
      ["module:maps", "module:news"],
      ["module:maps", "service:dmi-bot", "module:news"],
    ],
    [
      "keeps a hidden place when a shown one is taken away",
      stored,
      shown,
      ["module:maps"],
      ["module:maps", "service:dmi-bot"],
    ],
    [
      "stores the edit of a bar never edited",
      null,
      ["module:news", "module:maps"],
      ["module:maps"],
      ["module:maps"],
    ],
    [
      "does not repeat a hidden place the edit adds again",
      stored,
      shown,
      ["module:news", "module:maps", "service:dmi-bot"],
      ["module:news", "module:maps", "service:dmi-bot"],
    ],
  ])("%s", (_case, storedBar, shownBar, edited, expected) => {
    // act
    const next = storedAfterEdit(storedBar, shownBar, edited);

    // assert
    expect(next).toEqual(expected);
  });
});

describe("togglePlace, moveUp and moveDown", () => {
  const bar: PlaceId[] = ["module:news", "module:maps", "module:booklet"];

  it.each<[string, PlaceId[], PlaceId[]]>([
    ["togglePlace adds at the end", togglePlace(bar, "service:bot"), [...bar, "service:bot"]],
    ["togglePlace takes away", togglePlace(bar, "module:maps"), ["module:news", "module:booklet"]],
    [
      "moveUp swaps with the one before",
      moveUp(bar, "module:maps"),
      ["module:maps", "module:news", "module:booklet"],
    ],
    ["moveUp keeps the first", moveUp(bar, "module:news"), bar],
    [
      "moveDown swaps with the one after",
      moveDown(bar, "module:maps"),
      ["module:news", "module:booklet", "module:maps"],
    ],
    ["moveDown keeps the last", moveDown(bar, "module:booklet"), bar],
    ["moveDown ignores a missing place", moveDown(bar, "service:bot"), bar],
    ["moveUp ignores a missing place", moveUp(bar, "service:bot"), bar],
  ])("%s", (_case, result, expected) => {
    // assert
    expect(result).toEqual(expected);
  });
});

describe("dragOffset", () => {
  it.each([
    ["follows the finger between pages", 1, 3, -50, -50],
    ["follows the finger back between pages", 1, 3, 50, 50],
    ["resists past the first page", 0, 3, 50, 15],
    ["resists past the last page", 2, 3, -50, -15],
    ["follows the finger from the first page forward", 0, 3, -50, -50],
  ])("%s", (_case, page, total, dx, expected) => {
    // act
    const offset = dragOffset(page, total, dx);

    // assert
    expect(offset).toBeCloseTo(expected);
  });
});

describe("nextPage", () => {
  it.each([
    ["a swipe to the left shows the next page", 0, 3, -60, 1],
    ["a swipe to the right shows the page before", 2, 3, 60, 1],
    ["the last page stays the last", 2, 3, -60, 2],
    ["the first page stays the first", 0, 3, 60, 0],
    ["a short swipe changes nothing", 1, 3, -20, 1],
  ])("%s", (_case, page, total, dx, expected) => {
    // act
    const next = nextPage(page, total, dx);

    // assert
    expect(next).toBe(expected);
  });
});

describe("pageShowing", () => {
  const split = pages(["module:news", "service:bot", "module:maps", "module:channels"]);

  it.each([
    ["the page of the module open", "/channels", 0, 1],
    ["the same page when the module is on it", "/news", 0, 0],
    ["the current page for a route that is no module", "/profile", 1, 1],
    ["the current page for a module the bar does not hold", "/booklet", 1, 1],
  ])("gives %s", (_case, pathname, current, expected) => {
    // act
    const page = pageShowing(split, pathname, current);

    // assert
    expect(page).toBe(expected);
  });
});

describe("openButton", () => {
  const fixed = ["/", "/services"];
  const split = pages(["module:news", "service:bot", "module:maps", "module:channels"]);

  it.each([
    ["Home", "/", { zone: "fixed", index: 0 }],
    ["Services", "/services", { zone: "fixed", index: 1 }],
    ["a module on the first page", "/maps", { zone: "places", page: 0, index: 2 }],
    ["a module on the second page", "/channels", { zone: "places", page: 1, index: 0 }],
    ["a module the bar does not hold", "/booklet", null],
    ["a page that is no tab", "/profile", null],
  ])("finds %s", (_case, pathname, expected) => {
    // act
    const open = openButton(fixed, split, pathname);

    // assert
    expect(open).toEqual(expected);
  });
});

describe("buttonWidth and buttonLeft", () => {
  it.each([
    [202, 2, 0, 100, 0],
    [202, 2, 1, 100, 102],
    [304, 3, 2, 100, 204],
  ])("in a zone %d wide with %d buttons, button %d", (zone, count, index, width, left) => {
    // act
    const shown = { width: buttonWidth(zone, count), left: buttonLeft(zone, count, index) };

    // assert
    expect(shown).toEqual({ width, left });
  });
});

describe("placeLeft", () => {
  it.each([
    [0, 0, 0],
    [0, 2, 204],
    [1, 1, 306 + 102],
  ])("puts page %d, place %d at %d", (page, index, expected) => {
    // act
    const left = placeLeft(304, page, index);

    // assert
    expect(left).toBe(expected);
  });
});

describe("pageLeft", () => {
  it.each([
    [0, 0],
    [2, -2 * 302],
  ])("puts page %d at %d", (page, expected) => {
    // act
    const left = pageLeft(page, 300);

    // assert
    expect(left).toBeCloseTo(expected);
  });
});

describe("placeButton", () => {
  const split = pages(["module:news", "module:maps", "module:booklet", "service:bot"]);

  it.each([
    ["a place of the second page", "service:bot", { zone: "places", page: 1, index: 0 }],
    ["a place the bar does not hold", "service:canteen", null],
  ] as const)("finds %s", (_case, place, expected) => {
    // act
    const open = placeButton(split, place);

    // assert
    expect(open).toEqual(expected);
  });
});
