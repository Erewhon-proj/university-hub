import { act, fireEvent, render, screen } from "@testing-library/react-native";
import {
  Linking,
  PanResponder,
  Pressable,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
} from "react-native";

import type { SpottedFeed } from "../../lib/api/spotted";
import type { University } from "../../lib/api/universities";
import { SPOTTED_SEEN_KEY } from "../../lib/storage/spottedStorage";
import { useSettings } from "../../settings/SettingsContext";
import { answeringPaths, type FakeFetch } from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { makeModuleService } from "../../testing/sampleCatalogue";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { spottedChannel, spottedFeed, spottedPost } from "../../testing/spottedFeed";
import { withCatalogue } from "../../testing/withCatalogue";
import { withSafeArea } from "../../testing/withSafeArea";
import { OpenerProvider } from "../opening/OpenerContext";
import { SpottedProvider } from "./SpottedContext";
import { SpottedScreen } from "./SpottedScreen";

/** Whether the page is on screen, as the tab bar says, and who listens to it. */
const mockPage = { shown: true, listeners: new Set<() => void>() };

jest.mock("expo-router", () => {
  const { useSyncExternalStore } = jest.requireActual<typeof import("react")>("react");
  return {
    ...jest.requireActual<typeof import("expo-router")>("expo-router"),
    useIsFocused: () =>
      useSyncExternalStore(
        (listener: () => void) => {
          mockPage.listeners.add(listener);
          return () => mockPage.listeners.delete(listener);
        },
        () => mockPage.shown,
      ),
  };
});

/** Puts the page on screen or takes it away, as moving between the tabs does. */
async function setShown(shown: boolean) {
  await act(async () => {
    mockPage.shown = shown;
    mockPage.listeners.forEach((listener) => listener());
  });
}

/** Leaves the page for another tab and comes back. */
async function showAgain() {
  await setShown(false);
  await setShown(true);
}

const NOW = new Date("2026-12-30T10:00:00Z");
const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };
const spottedService = makeModuleService("spotted", {
  name: { it: "Spotted", en: "Spotted" },
  description: { it: "I post del canale pubblico.", en: "The posts of the public channel." },
});
const other = spottedChannel({
  username: "Spotted_Other",
  name: { it: "Spotted Altro", en: "Other Spotted" },
});
const photo = spottedPost({ number: 3, text: "", media: "photo" });
const words = spottedPost({
  number: 2,
  text: "Invented post two",
  publishedAt: "2026-12-29T10:00:00Z",
});
const fromOther = spottedPost({ channel: "Spotted_Other", number: 9, text: "Invented other post" });
const oldest = spottedPost({
  number: 1,
  text: "Invented post one",
  publishedAt: "2026-12-28T10:00:00Z",
});

/** A backend with these Spotted posts and the catalogue that lists the Spotted module. */
function backend(feed: SpottedFeed | null, artsFeed: SpottedFeed | null = null): FakeFetch {
  return answeringPaths({
    "/v1/departments/science/services": [spottedService],
    "/v1/departments/arts/services": [spottedService],
    ...(feed === null ? {} : { "/v1/departments/science/spotted": feed }),
    ...(artsFeed === null ? {} : { "/v1/departments/arts/spotted": artsFeed }),
  });
}

/** Chooses a department, as the profile does. */
function ChooseDepartment() {
  const { updateSettings } = useSettings();
  return (
    <>
      {["arts", "science"].map((departmentId) => (
        <Pressable
          key={departmentId}
          role="button"
          aria-label={`choose ${departmentId}`}
          onPress={() => updateSettings({ departmentId })}
        />
      ))}
    </>
  );
}

async function renderSpotted(fetchFunction: FakeFetch, store: FakeStore = fakeStore()) {
  await render(
    withSafeArea(
      withCatalogue(
        <SpottedProvider store={store} fetchFunction={fetchFunction}>
          <OpenerProvider>
            <SpottedScreen />
            <ChooseDepartment />
          </OpenerProvider>
        </SpottedProvider>,
        { copy: withBackend, fetchFunction, store },
      ),
    ),
  );
}

async function press(role: "button" | "radio" | "checkbox", name: string | RegExp) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/** Moves a finger over the story by `dx` and `dy` and lets it go, through the last swipe made. */
async function swipe(create: jest.SpyInstance, dx: number, dy: number) {
  const callbacks = create.mock.calls.at(-1)?.[0] as PanResponderCallbacks;
  const event = {} as GestureResponderEvent;
  const move = { dx, dy } as PanResponderGestureState;
  await act(async () => {
    if (callbacks.onMoveShouldSetPanResponder?.(event, move) === true) {
      callbacks.onPanResponderRelease?.(event, move);
    }
  });
}

/** How many times the page asked the backend for the posts. */
function spottedCalls(fetchFunction: FakeFetch): number {
  return fetchFunction.mock.calls.filter(([request]) => request.url.endsWith("/spotted")).length;
}

describe("SpottedScreen", () => {
  // The time limit of the university's request, which never ends, must not outlive its test.
  beforeEach(() => {
    mockPage.shown = true;
    jest.useFakeTimers({ now: NOW });
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("shows the posts newest first, with their channel, age, text and media", async () => {
    // act
    await renderSpotted(backend(spottedFeed([photo, words])));

    // assert
    const cards = await screen.findAllByRole("button", { name: /^Post di Spotted Test/ });
    expect(cards).toEqual([
      screen.getByRole("button", {
        name: "Post di Spotted Test, 2 ore fa. Foto, Apri su Telegram",
      }),
      screen.getByRole("button", { name: "Post di Spotted Test, 1 giorno fa. Invented post two" }),
    ]);
    expect(screen.getByText("Foto · Apri su Telegram")).toBeOnTheScreen();
    expect(screen.getByText("Invented post two")).toBeOnTheScreen();
  });

  it("opens a post on Telegram after the confirmation", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderSpotted(backend(spottedFeed([words])));
    await fireEvent.press(await screen.findByRole("button", { name: /^Post di Spotted Test/ }));

    // act
    await press("button", "Apri in Telegram");

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://t.me/Spotted_Test/2");
  });

  it("starts the stories at the newest post, with the older ones a step back", async () => {
    // arrange
    await renderSpotted(backend(spottedFeed([photo, words])));
    await screen.findByText("Invented post two");

    // act
    await press("radio", "Storie");

    // assert
    expect(screen.getByText("2 di 2")).toBeOnTheScreen();
    expect(screen.getByText("Tocca ai lati o scorri per cambiare post")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Post successivo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Post precedente" })).toBeEnabled();
  });

  it("moves through the stories by the sides and stops at the ends", async () => {
    // arrange
    await renderSpotted(backend(spottedFeed([photo, words])));
    await screen.findByText("Invented post two");
    await press("radio", "Storie");

    // act
    await press("button", "Post precedente");
    const first = screen.getByText("1 di 2");
    await press("button", "Post precedente");
    const stillFirst = screen.getByText("1 di 2");
    await press("button", "Post successivo");

    // assert
    expect(first).toBeTruthy();
    expect(stillFirst).toBeTruthy();
    expect(screen.getByText("2 di 2")).toBeOnTheScreen();
  });

  it.each([
    ["to the right, to the older post", 80, 0, "1 di 2"],
    ["too short to change it", 20, 0, "2 di 2"],
    ["up and down, which is no swipe", 10, 80, "2 di 2"],
  ])("moves the story by a swipe %s", async (_case, dx, dy, position) => {
    // arrange
    const create = jest.spyOn(PanResponder, "create");
    await renderSpotted(backend(spottedFeed([photo, words])));
    await screen.findByText("Invented post two");
    await press("radio", "Storie");

    // act
    await swipe(create, dx, dy);

    // assert
    expect(screen.getByText(position)).toBeOnTheScreen();
  });

  it("starts the stories at the first new post", async () => {
    // arrange
    const store = fakeStore({ [SPOTTED_SEEN_KEY]: '{"Spotted_Test":1}' });
    await renderSpotted(backend(spottedFeed([photo, words, oldest])), store);
    await screen.findByText("Invented post two");

    // act
    await press("radio", "Storie");

    // assert
    expect(screen.getByText("2 di 3")).toBeOnTheScreen();
    expect(screen.getByText("Invented post two")).toBeOnTheScreen();
  });

  it("keeps the story reached when the list is shown and then the stories again", async () => {
    // arrange
    await renderSpotted(backend(spottedFeed([photo, words])));
    await screen.findByText("Invented post two");
    await press("radio", "Storie");
    await press("button", "Post precedente");

    // act
    await press("radio", "Lista");
    await press("radio", "Storie");

    // assert
    expect(screen.getByText("1 di 2")).toBeOnTheScreen();
  });

  it("keeps the story shown when the page is shown again", async () => {
    // arrange
    const store = fakeStore({ [SPOTTED_SEEN_KEY]: '{"Spotted_Test":1}' });
    await renderSpotted(backend(spottedFeed([photo, words, oldest])), store);
    await screen.findByText("Invented post two");
    await press("radio", "Storie");

    // act
    await showAgain();

    // assert
    expect(screen.getByText("2 di 3")).toBeOnTheScreen();
    expect(screen.queryAllByText("Nuovo")).toHaveLength(0);
  });

  it("marks nothing as seen that was loaded while the page was not on screen", async () => {
    // arrange
    const store = fakeStore();
    const arts = {
      ...spottedFeed([spottedPost({ channel: "Spotted_Arts", number: 7, text: "Only arts" })]),
      channels: [spottedChannel({ username: "Spotted_Arts" })],
    };
    await renderSpotted(backend(spottedFeed([words]), arts), store);
    await screen.findByText("Invented post two");
    await setShown(false);

    // act
    await press("button", "choose arts");
    await screen.findByText("Only arts");
    const whileAway = store.saved.get(SPOTTED_SEEN_KEY);
    await setShown(true);

    // assert
    expect(whileAway).toBe('{"Spotted_Test":2}');
    expect(store.saved.get(SPOTTED_SEEN_KEY)).toBe('{"Spotted_Test":2,"Spotted_Arts":7}');
  });

  it("keeps the new labels of a visit when the posts load again", async () => {
    // arrange
    const store = fakeStore({ [SPOTTED_SEEN_KEY]: '{"Spotted_Test":1}' });
    const fetchFunction = backend(spottedFeed([words, oldest]));
    await renderSpotted(fetchFunction, store);
    await screen.findByText("Invented post two");

    // act
    await press("button", "choose arts");
    await press("button", "choose science");

    // assert
    expect(await screen.findByText("Invented post two")).toBeOnTheScreen();
    expect(screen.getAllByText("Nuovo")).toHaveLength(1);
  });

  it("loads the posts again each time the page is shown again", async () => {
    // arrange
    const fetchFunction = backend(spottedFeed([words]));
    await renderSpotted(fetchFunction);
    await screen.findByText("Invented post two");
    const before = spottedCalls(fetchFunction);

    // act
    await showAgain();
    await screen.findByText("Invented post two");

    // assert
    expect(before).toBe(1);
    expect(spottedCalls(fetchFunction)).toBe(2);
  });

  it("opens the post of a story on Telegram", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderSpotted(backend(spottedFeed([words])));
    await screen.findByText("Invented post two");
    await press("radio", "Storie");

    // act
    await press("button", "Apri su Telegram");
    await press("button", "Apri in Telegram");

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://t.me/Spotted_Test/2");
  });

  it("has no channel filter with one channel", async () => {
    // act
    await renderSpotted(backend(spottedFeed([words])));
    await screen.findByText("Invented post two");

    // assert
    expect(screen.queryByRole("button", { name: /^Canale/ })).toBeNull();
  });

  it("filters the posts by channel when there are several", async () => {
    // arrange
    const feed = { ...spottedFeed([fromOther, words]), channels: [spottedChannel(), other] };
    await renderSpotted(backend(feed));
    await screen.findByText("Invented other post");

    // act
    await press("button", "Canale");
    await press("checkbox", /Spotted Altro/);

    // assert
    expect(screen.queryByText("Invented other post")).toBeNull();
    expect(screen.getByText("Invented post two")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Canale: 1" })).toBeOnTheScreen();
  });

  it("chooses every channel again from the filter", async () => {
    // arrange
    const feed = { ...spottedFeed([fromOther, words]), channels: [spottedChannel(), other] };
    await renderSpotted(backend(feed));
    await screen.findByText("Invented other post");
    await press("button", "Canale");
    await press("checkbox", /Spotted Altro/);

    // act
    await press("button", "Seleziona tutte");
    await press("button", "Fatto");

    // assert
    expect(screen.getByText("Invented other post")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Canale" })).toBeOnTheScreen();
  });

  it("shows no post when every channel is taken out of the filter", async () => {
    // arrange
    const feed = { ...spottedFeed([fromOther, words]), channels: [spottedChannel(), other] };
    await renderSpotted(backend(feed));
    await screen.findByText("Invented other post");
    await press("button", "Canale");

    // act
    await press("button", "Deseleziona tutte");

    // assert
    expect(screen.queryByText("Invented other post")).toBeNull();
    expect(screen.queryByText("Invented post two")).toBeNull();
    expect(screen.getByRole("button", { name: "Canale: 0" })).toBeOnTheScreen();
  });

  it("shows every channel of a new department, whatever the filter was", async () => {
    // arrange
    const university = spottedChannel({
      username: "Spotted_University",
      name: { it: "Spotted Ateneo", en: "University Spotted" },
    });
    const inScience = spottedPost({ channel: "Spotted_University", number: 5, text: "Both" });
    const inArts = spottedPost({ channel: "Spotted_Arts", number: 7, text: "Only arts" });
    const science = {
      ...spottedFeed([inScience, words]),
      channels: [spottedChannel(), university],
    };
    const arts = {
      ...spottedFeed([inArts, inScience]),
      channels: [spottedChannel({ username: "Spotted_Arts" }), university],
    };
    await renderSpotted(backend(science, arts));
    await screen.findByText("Both");
    await press("button", "Canale");
    await press("checkbox", /Spotted Test/);
    await press("button", "Fatto");

    // act
    await press("button", "choose arts");

    // assert
    expect(await screen.findByText("Only arts")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Canale" })).toBeOnTheScreen();
  });

  it("says when there are no posts, and still offers to write one", async () => {
    // act
    await renderSpotted(backend(spottedFeed([])));

    // assert
    expect(await screen.findByText("Nessun post negli ultimi 30 giorni.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Scrivi un post" })).toBeOnTheScreen();
  });

  it("shows the error with retry, and no button, when the backend does not answer", async () => {
    // act
    await renderSpotted(backend(null));

    // assert
    expect(await screen.findByText("Riprova")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Scrivi un post" })).toBeNull();
  });

  it.each([
    ["the first visit", fakeStore(), 0],
    ["a later visit", fakeStore({ [SPOTTED_SEEN_KEY]: '{"Spotted_Test":2}' }), 1],
  ])("marks as new the posts that came after %s", async (_case, store, count) => {
    // act
    await renderSpotted(backend(spottedFeed([photo, words])), store);
    await screen.findByText("Invented post two");

    // assert
    expect(screen.queryAllByText("Nuovo")).toHaveLength(count);
  });

  it("opens the bot of the only channel", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderSpotted(backend(spottedFeed([words])));
    await screen.findByText("Invented post two");

    // act
    await press("button", "Scrivi un post");
    await press("button", "Apri in Telegram");

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://t.me/Spotted_Test_bot");
  });

  it("asks which channel to write to when there are several", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    const feed = { ...spottedFeed([words]), channels: [spottedChannel(), other] };
    await renderSpotted(backend(feed));
    await screen.findByText("Invented post two");

    // act
    await press("button", "Scrivi un post");
    await press("button", "Spotted Altro");
    await press("button", "Apri in Telegram");

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://t.me/Spotted_Other_bot");
  });

  it("shows the description of the Spotted service in its info sheet", async () => {
    // arrange
    await renderSpotted(backend(spottedFeed([words])));
    await screen.findByText("Invented post two");

    // act
    await press("button", "Informazioni");

    // assert
    expect(screen.getByText("I post del canale pubblico.")).toBeOnTheScreen();
  });
});
