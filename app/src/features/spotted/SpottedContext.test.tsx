import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import type { FetchFunction } from "../../lib/api/dataSource";
import type { University } from "../../lib/api/universities";
import { SPOTTED_SEEN_KEY } from "../../lib/storage/spottedStorage";
import { answeringPaths, failingNetwork } from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { spottedFeed, spottedPost } from "../../testing/spottedFeed";
import { withUniversity } from "../../testing/withUniversity";
import { SpottedProvider, useSpotted } from "./SpottedContext";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };

/** Shows where the posts came from and the marks before them. */
function Probe() {
  const { result, seenBefore } = useSpotted();
  const loaded = result === "loading" ? "loading" : result.source;
  return <Text>{`${loaded} · before: ${JSON.stringify(seenBefore) ?? "unknown"}`}</Text>;
}

function renderProbe(store: FakeStore, fetchFunction: FetchFunction) {
  return render(
    withUniversity(
      <SpottedProvider store={store} fetchFunction={fetchFunction}>
        <Probe />
      </SpottedProvider>,
      { copy: withBackend, store },
    ),
  );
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

  it("needs its provider", async () => {
    // arrange
    jest.spyOn(console, "error").mockImplementation(() => {});

    // act
    const rendering = render(withUniversity(<Probe />));

    // assert
    await expect(rendering).rejects.toThrow("useSpotted needs a SpottedProvider");
  });
});
