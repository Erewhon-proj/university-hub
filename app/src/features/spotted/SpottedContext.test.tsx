import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import type { FetchFunction } from "../../lib/api/dataSource";
import type { University } from "../../lib/api/universities";
import { SPOTTED_SEEN_KEY } from "../../lib/storage/spottedStorage";
import { answeringPaths, failingNetwork, type FakeFetch } from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { spottedFeed, spottedPost } from "../../testing/spottedFeed";
import { withUniversity } from "../../testing/withUniversity";
import { useSettings } from "../../settings/SettingsContext";
import { SpottedProvider, useSpotted } from "./SpottedContext";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };

/**
 * Shows where the posts came from and the marks before them, and on a press loads them again,
 * changes department or takes the page off screen and back.
 */
function Probe({ shownAtFirst = true }: { shownAtFirst?: boolean }) {
  const [shown, setShown] = useState(shownAtFirst);
  const { result, reload, seenBefore } = useSpotted(shown);
  const { updateSettings } = useSettings();
  const loaded = result === "loading" ? "loading" : result.source;
  return (
    <View>
      <Text>{`${loaded} · before: ${JSON.stringify(seenBefore) ?? "unknown"}`}</Text>
      <Pressable role="button" aria-label="reload" onPress={reload} />
      <Pressable role="button" aria-label="toggle page" onPress={() => setShown(!shown)} />
      <Pressable
        role="button"
        aria-label="choose arts"
        onPress={() => updateSettings({ departmentId: "arts" })}
      />
    </View>
  );
}

function renderProbe(
  store: FakeStore,
  fetchFunction: FetchFunction,
  university: University = withBackend,
  shownAtFirst = true,
) {
  return render(
    withUniversity(
      <SpottedProvider store={store} fetchFunction={fetchFunction}>
        <Probe shownAtFirst={shownAtFirst} />
      </SpottedProvider>,
      { copy: university, store },
    ),
  );
}

/** The department each request of the posts asked for. */
function departmentsAsked(fetchFunction: FakeFetch): string[] {
  return fetchFunction.mock.calls.map(([request]) => new URL(request.url).pathname.split("/")[3]);
}

const backendWithPosts = answeringPaths({
  "/v1/departments/science/spotted": spottedFeed([
    spottedPost({ number: 3 }),
    spottedPost({ number: 2 }),
  ]),
});

describe("useSpotted", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("knows nothing seen at the first visit, then keeps the newest post as seen", async () => {
    // arrange
    const store = fakeStore();

    // act
    await renderProbe(store, backendWithPosts);

    // assert
    expect(await screen.findByText("backend · before: null")).toBeOnTheScreen();
    expect(store.saved.get(SPOTTED_SEEN_KEY)).toBe('{"Spotted_Test":3}');
  });

  it("gives the marks of the last visit, and keeps the new ones", async () => {
    // arrange
    const store = fakeStore({ [SPOTTED_SEEN_KEY]: '{"Spotted_Test":2}' });

    // act
    await renderProbe(store, backendWithPosts);

    // assert
    expect(await screen.findByText('backend · before: {"Spotted_Test":2}')).toBeOnTheScreen();
    expect(store.saved.get(SPOTTED_SEEN_KEY)).toBe('{"Spotted_Test":3}');
  });

  it("keeps no mark and no post when the backend does not answer", async () => {
    // arrange
    const store = fakeStore();

    // act
    await renderProbe(store, failingNetwork());

    // assert
    expect(await screen.findByText("error · before: unknown")).toBeOnTheScreen();
    expect([...store.saved.keys()].filter((key) => key.startsWith("hub.s"))).toEqual([]);
  });

  it("keeps the marks of the start of a visit through a new load", async () => {
    // arrange
    const fetchFunction = answeringPaths({
      "/v1/departments/science/spotted": spottedFeed([spottedPost({ number: 3 })]),
    });
    await renderProbe(fakeStore(), fetchFunction);
    await screen.findByText("backend · before: null");

    // act
    await fireEvent.press(screen.getByRole("button", { name: "reload" }));

    // assert
    expect(await screen.findByText("backend · before: null")).toBeOnTheScreen();
    expect(fetchFunction).toHaveBeenCalledTimes(2);
  });

  it("compares a new visit with the marks the last one left", async () => {
    // arrange
    await renderProbe(fakeStore(), backendWithPosts);
    await screen.findByText("backend · before: null");

    // act
    await fireEvent.press(screen.getByRole("button", { name: "toggle page" }));
    await fireEvent.press(screen.getByRole("button", { name: "toggle page" }));

    // assert
    expect(await screen.findByText('backend · before: {"Spotted_Test":3}')).toBeOnTheScreen();
  });

  it("marks nothing as seen until the page is on screen", async () => {
    // arrange
    const store = fakeStore();
    await renderProbe(store, backendWithPosts, withBackend, false);
    await screen.findByText("backend · before: unknown");
    const whileAway = store.saved.has(SPOTTED_SEEN_KEY);

    // act
    await fireEvent.press(screen.getByRole("button", { name: "toggle page" }));

    // assert
    expect(whileAway).toBe(false);
    expect(await screen.findByText("backend · before: null")).toBeOnTheScreen();
    expect(store.saved.get(SPOTTED_SEEN_KEY)).toBe('{"Spotted_Test":3}');
  });

  it("loads the posts of a new department when the choice changes", async () => {
    // arrange
    const fetchFunction = answeringPaths({
      "/v1/departments/science/spotted": spottedFeed([spottedPost({ number: 3 })]),
      "/v1/departments/arts/spotted": spottedFeed([]),
    });
    await renderProbe(fakeStore(), fetchFunction);
    await screen.findByText("backend · before: null");

    // act
    await fireEvent.press(screen.getByRole("button", { name: "choose arts" }));

    // assert
    expect(await screen.findByText("backend · before: null")).toBeOnTheScreen();
    expect(departmentsAsked(fetchFunction)).toEqual(["science", "arts"]);
  });

  it("keeps no mark from the demo posts of a university with no backend", async () => {
    // arrange
    const store = fakeStore();

    // act
    await renderProbe(store, backendWithPosts, sampleUniversity);

    // assert
    expect(await screen.findByText("demo · before: unknown")).toBeOnTheScreen();
    expect(store.saved.has(SPOTTED_SEEN_KEY)).toBe(false);
  });

  it("needs its provider", async () => {
    // arrange
    jest.spyOn(console, "error").mockImplementation(() => {});

    // act
    const rendering = render(withUniversity(<Probe />));

    // assert
    await expect(rendering).rejects.toThrow("useSpotted needs a SpottedProvider");
  });
});
