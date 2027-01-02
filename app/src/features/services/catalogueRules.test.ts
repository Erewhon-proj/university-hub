import type { AccessLevel, Service } from "../../lib/api/catalogue";
import type { DataResult } from "../../lib/api/dataSource";
import { makeChannel, makeModuleService, makeService } from "../../testing/sampleCatalogue";
import { SAMPLE_SERVICES } from "./sampleCatalogue";
import {
  availableModules,
  canOpen,
  filterChannels,
  filterServices,
  issuesUrl,
  loadedData,
  loadedServices,
  matchesChannelSearch,
  matchesServiceSearch,
  NO_CHANNEL_FILTER,
  NO_SERVICE_FILTER,
  toggleAllCategories,
  toggleCategory,
  type ChannelFilters,
  type ServiceFilters,
  moduleService,
  serviceIcon,
  visibleServices,
  withAppServices,
  BOOKLET_SERVICE,
} from "./catalogueRules";

describe("loadedData", () => {
  const services = [makeService({ id: "bot" })];

  it.each<[string, DataResult<Service[]> | "loading", Service[] | null]>([
    ["nothing while it loads", "loading", null],
    ["nothing after an error", { source: "error" }, null],
    ["the answer of the backend", { source: "backend", data: services }, services],
    [
      "the saved copy",
      { source: "saved", data: services, savedAt: "2026-12-31T10:00:00Z" },
      services,
    ],
    ["the sample data", { source: "demo", data: services }, services],
  ])("gives %s", (_case, result, expected) => {
    // act
    const data = loadedData(result);

    // assert
    expect(data).toEqual(expected);
  });

  it("gives no services while the catalogue loads", () => {
    // act
    const loaded = loadedServices("loading");

    // assert
    expect(loaded).toEqual([]);
  });
});

describe("serviceIcon", () => {
  it.each([
    ["its own icon when the app knows it", makeService({ icon: "chat" }), "chatbubbles-outline"],
    ["the category icon without an icon", makeService({ icon: null }), "school-outline"],
    ["the category icon for an unknown icon", makeService({ icon: "rocket" }), "school-outline"],
  ])("gives %s", (_case, service, expected) => {
    // act
    const icon = serviceIcon(service);

    // assert
    expect(icon).toBe(expected);
  });
});

describe("visibleServices", () => {
  it("leaves out a native service of a module the app does not have", () => {
    // arrange
    const services = [makeModuleService("news"), makeModuleService("radio"), makeService()];

    // act
    const visible = visibleServices(services);

    // assert
    expect(visible.map((service) => service.id)).toEqual(["news", "study-room"]);
  });
});

describe("withAppServices", () => {
  it.each<[string, Service[], string[]]>([
    ["an empty catalogue", [], ["booklet"]],
    [
      "the end of a catalogue",
      [makeModuleService("news"), makeService()],
      ["news", "study-room", "booklet"],
    ],
  ])("adds the booklet to %s", (_case, services, expected) => {
    // act
    const withApp = withAppServices(services);

    // assert
    expect(withApp.map((service) => service.id)).toEqual(expected);
    expect(withApp.at(-1)).toBe(BOOKLET_SERVICE);
  });

  it("does not add the booklet twice when the catalogue lists it", () => {
    // arrange
    const listed = makeModuleService("booklet", { id: "department-booklet" });

    // act
    const withApp = withAppServices([listed]);

    // assert
    expect(withApp).toEqual([listed]);
  });
});

describe("filterServices", () => {
  const study = makeService({ id: "study", category: "study", official: true });
  const canteen = makeService({ id: "canteen", category: "canteen" });
  const services = [study, canteen];

  it.each<[string, Partial<ServiceFilters>, string[]]>([
    ["every service without a filter", {}, ["study", "canteen"]],
    ["only the favourites", { favouritesOnly: true }, ["canteen"]],
    ["only the official services", { officialOnly: true }, ["study"]],
    ["only the chosen categories", { categories: ["study"] }, ["study"]],
    [
      "the favourites of the chosen categories",
      { favouritesOnly: true, categories: ["study"] },
      [],
    ],
    ["nothing with no category chosen", { categories: [] }, []],
  ])("gives %s", (_case, filters, expected) => {
    // act
    const filtered = filterServices(
      services,
      { ...NO_SERVICE_FILTER, ...filters },
      new Set(["canteen"]),
    );

    // assert
    expect(filtered.map((service) => service.id)).toEqual(expected);
  });
});

describe("matchesServiceSearch", () => {
  const service = makeService({
    name: { it: "Aule studio", en: "Study rooms" },
    description: { it: "I posti liberi.", en: "Free seats." },
    tags: [{ it: "Università", en: "University" }],
    author: "Comunità di prova",
  });

  it.each([
    ["an empty search", "  ", true],
    ["the Italian name", "aule", true],
    ["the English name", "ROOMS", true],
    ["the description", "posti", true],
    ["a tag without its accent", "universita", true],
    ["the author", "comunita", true],
    ["a text it does not hold", "mensa", false],
  ])("matches %s", (_case, query, expected) => {
    // act
    const matches = matchesServiceSearch(service, query);

    // assert
    expect(matches).toBe(expected);
  });
});

describe("matchesChannelSearch", () => {
  const channel = makeChannel({
    name: { it: "Avvisi del dipartimento", en: "Department notices" },
    maintainer: "Rappresentanti",
    platform: "telegram",
  });

  it.each([
    ["an empty search", "", true],
    ["the Italian name", "avvisi", true],
    ["the English name", "NOTICES", true],
    ["the maintainer", "rappresent", true],
    ["the platform", "telegram", true],
    ["a text it does not hold", "mensa", false],
  ])("matches %s", (_case, query, expected) => {
    // act
    const matches = matchesChannelSearch(channel, query);

    // assert
    expect(matches).toBe(expected);
  });
});

describe("filterChannels", () => {
  const channels = [
    makeChannel({ id: "site", category: "university", official: true }),
    makeChannel({ id: "notices", category: "department", official: false }),
  ];
  const favourites = new Set(["notices"]);

  it.each<[string, Partial<ChannelFilters>, string[]]>([
    ["no filter", {}, ["site", "notices"]],
    ["one category", { categories: ["department"] }, ["notices"]],
    ["a category with no link", { categories: ["subjects"] }, []],
    ["the favourites only", { favouritesOnly: true }, ["notices"]],
    ["the official links only", { officialOnly: true }, ["site"]],
    ["the official favourites only", { favouritesOnly: true, officialOnly: true }, []],
  ])("with %s", (_case, filters, expected) => {
    // act
    const filtered = filterChannels(channels, { ...NO_CHANNEL_FILTER, ...filters }, favourites);

    // assert
    expect(filtered.map((channel) => channel.id)).toEqual(expected);
  });
});

describe("toggleCategory", () => {
  const all = ["study", "canteen", "sport"] as const;

  it.each<[string, (typeof all)[number][], (typeof all)[number], (typeof all)[number][]]>([
    ["takes a chosen category away", ["study", "canteen"], "study", ["canteen"]],
    ["adds a category in the order of all", ["sport"], "study", ["study", "sport"]],
  ])("%s", (_case, chosen, category, expected) => {
    // act
    const next = toggleCategory(chosen, category, all);

    // assert
    expect(next).toEqual(expected);
  });
});

describe("toggleAllCategories", () => {
  const all = ["study", "canteen", "sport"] as const;

  it.each<[string, (typeof all)[number][], (typeof all)[number][]]>([
    ["chooses every category when some are missing", ["canteen"], ["study", "canteen", "sport"]],
    ["chooses every category when none is chosen", [], ["study", "canteen", "sport"]],
    ["chooses none when all are chosen", ["study", "canteen", "sport"], []],
  ])("%s", (_case, chosen, expected) => {
    // act
    const next = toggleAllCategories(chosen, all);

    // assert
    expect(next).toEqual(expected);
  });
});

describe("canOpen", () => {
  it.each<[AccessLevel, AccessLevel, boolean]>([
    ["guest", "guest", true],
    ["verified", "guest", false],
    ["verified", "verified", true],
    ["verified", "official", true],
    ["official", "verified", false],
    ["official", "official", true],
  ])("an entry for %s opened by %s: %p", (required, user, expected) => {
    // act
    const allowed = canOpen(required, user);

    // assert
    expect(allowed).toBe(expected);
  });
});

describe("issuesUrl", () => {
  it.each([
    ["https://github.com/example/bot", "https://github.com/example/bot/issues"],
    ["https://github.com/example/bot/", "https://github.com/example/bot/issues"],
    ["https://github.com/example", null],
    ["https://gitlab.com/example/bot", null],
    ["https://github.com/example/bot/tree/main", null],
    [null, null],
  ])("for the code %p gives %p", (code, expected) => {
    // act
    const url = issuesUrl(code);

    // assert
    expect(url).toBe(expected);
  });
});

describe("availableModules", () => {
  it.each([
    ["only the booklet without native services", [makeService()], ["booklet"]],
    [
      "the listed modules and the booklet",
      [makeModuleService("news"), makeModuleService("maps")],
      ["booklet", "maps", "news"],
    ],
    ["no unknown module", [makeModuleService("radio")], ["booklet"]],
    ["Spotted when the catalogue lists it", [makeModuleService("spotted")], ["booklet", "spotted"]],
    [
      "no Spotted in the sample catalogue",
      SAMPLE_SERVICES,
      ["booklet", "channels", "maps", "news"],
    ],
  ])("gives %s", (_case, services, expected) => {
    // act
    const modules = availableModules(services);

    // assert
    expect([...modules].sort()).toEqual(expected);
  });
});

describe("moduleService", () => {
  it("finds the native service of a module, or nothing", () => {
    // arrange
    const news = makeModuleService("news");

    // act
    const found = moduleService([makeService(), news], "news");
    const missing = moduleService([makeService()], "maps");

    // assert
    expect(found).toBe(news);
    expect(missing).toBeNull();
  });
});
