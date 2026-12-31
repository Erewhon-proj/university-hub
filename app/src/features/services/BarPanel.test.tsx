import { fireEvent, render, screen } from "@testing-library/react-native";

import type { University } from "../../lib/api/universities";
import { BAR_KEY, type StoredCatalogue } from "../../lib/storage/catalogueStorage";
import { answeringPaths, failingNetwork, neverAnswering } from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { makeModuleService, makeService } from "../../testing/sampleCatalogue";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { withCatalogue } from "../../testing/withCatalogue";
import { BarPanel } from "./BarPanel";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };
const bot = makeService({ id: "bot", name: { it: "Bot", en: "Bot" }, kind: "telegram" });
const catalogue = [makeModuleService("news"), makeModuleService("maps"), bot];

async function renderPanel(store: FakeStore, stored: Partial<StoredCatalogue> = {}) {
  const onClose = jest.fn();
  await render(
    withCatalogue(<BarPanel visible onClose={onClose} />, {
      copy: withBackend,
      store,
      stored,
      fetchFunction: answeringPaths({ "/v1/departments/science/services": catalogue }),
    }),
  );
  await screen.findByRole("checkbox", { name: "News" });
  return onClose;
}

function storedBar(store: FakeStore): unknown {
  return JSON.parse(store.saved.get(BAR_KEY) ?? "null");
}

async function press(role: "button" | "checkbox", name: string) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

describe("BarPanel", () => {
  // The time limit of the university's request, which never ends, must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("offers the defaults and the favourites, checked when they are in the bar", async () => {
    // act
    await renderPanel(fakeStore(), { favourites: ["bot"] });

    // assert
    expect(screen.getByRole("checkbox", { name: "News", checked: true })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Libretto", checked: true })).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Bot", checked: false })).toBeTruthy();
  });

  it("adds a favourite at the end of the bar and stores it", async () => {
    // arrange
    const store = fakeStore();
    await renderPanel(store, { favourites: ["bot"] });

    // act
    await press("checkbox", "Bot");

    // assert
    expect(storedBar(store)).toEqual([
      "module:news",
      "module:maps",
      "module:booklet",
      "service:bot",
    ]);
  });

  it("takes a place away", async () => {
    // arrange
    const store = fakeStore();
    await renderPanel(store);

    // act
    await press("checkbox", "Mappe");

    // assert
    expect(storedBar(store)).toEqual(["module:news", "module:booklet"]);
    expect(screen.getByRole("checkbox", { name: "Mappe", checked: false })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sposta su: Mappe" })).toBeNull();
  });

  it.each([
    ["Sposta su: Mappe", ["module:maps", "module:news", "module:booklet"]],
    ["Sposta giù: Mappe", ["module:news", "module:booklet", "module:maps"]],
  ])("changes the order with %s", async (name, expected) => {
    // arrange
    const store = fakeStore();
    await renderPanel(store);

    // act
    await press("button", name);

    // assert
    expect(storedBar(store)).toEqual(expected);
  });

  it("cannot move the first place up or the last one down", async () => {
    // act
    await renderPanel(fakeStore());

    // assert
    expect(screen.getByRole("button", { name: "Sposta su: News" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Sposta giù: Libretto" })).toBeDisabled();
  });

  it.each([
    ["while the services load", neverAnswering(), "status"],
    ["when the services cannot be loaded", failingNetwork(), "alert"],
  ] as const)("offers nothing to change %s", async (_case, fetchFunction, role) => {
    // arrange
    const store = fakeStore();

    // act
    await render(
      withCatalogue(<BarPanel visible onClose={() => {}} />, {
        copy: withBackend,
        store,
        stored: { favourites: ["bot"], bar: ["service:bot"] },
        fetchFunction,
      }),
    );

    // assert
    expect(await screen.findByRole(role)).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(store.saved.has(BAR_KEY)).toBe(false);
  });

  it("closes with Done", async () => {
    // arrange
    const onClose = await renderPanel(fakeStore());

    // act
    await press("button", "Fatto");

    // assert
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
