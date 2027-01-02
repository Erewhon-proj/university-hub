import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text, View } from "react-native";

import type { FetchFunction } from "../../lib/api/dataSource";
import { loadSpotted } from "../../lib/api/spotted";
import type { University } from "../../lib/api/universities";
import { answeringPaths, failingNetwork } from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { spottedFeed } from "../../testing/spottedFeed";
import { withUniversity } from "../../testing/withUniversity";
import { useDepartmentData } from "./useDepartmentData";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };

/** Shows where the loaded data came from, with no copy kept on the device, and loads again. */
function Probe({ fetchFunction }: { fetchFunction: FetchFunction }) {
  const { result, reload, refresh } = useDepartmentData(loadSpotted, fetchFunction, null);
  return (
    <View>
      <Text>{result === "loading" ? "loading" : result.source}</Text>
      <Pressable role="button" aria-label="reload" onPress={reload} />
      <Pressable role="button" aria-label="refresh" onPress={refresh} />
    </View>
  );
}

/** A backend that answers at once the first time, and then only when `answer` is called. */
function answeringLater(): { fetchFunction: FetchFunction; answer: () => void } {
  const feed = answeringPaths({ "/v1/departments/science/spotted": spottedFeed() });
  const waiting: (() => void)[] = [];
  let calls = 0;
  const fetchFunction: FetchFunction = (request) => {
    calls += 1;
    if (calls === 1) {
      return feed(request);
    }
    return new Promise((resolve) => waiting.push(() => resolve(feed(request))));
  };
  return { fetchFunction, answer: () => waiting.forEach((resume) => resume()) };
}

describe("useDepartmentData without a saved copy", () => {
  it.each([
    ["answers", answeringPaths({ "/v1/departments/science/spotted": spottedFeed() }), "backend"],
    ["does not answer", failingNetwork(), "error"],
  ])(
    "gives what the backend gives when it %s, and keeps nothing",
    async (_case, fakeFetch, shown) => {
      // arrange
      const store = fakeStore();

      // act
      await render(
        withUniversity(<Probe fetchFunction={fakeFetch} />, { copy: withBackend, store }),
      );

      // assert
      expect(await screen.findByText(shown)).toBeOnTheScreen();
      expect([...store.saved.keys()].filter((key) => key.startsWith("hub.saved."))).toEqual([]);
    },
  );
});

describe("useDepartmentData loading again", () => {
  it.each([
    ["reload", "loading"],
    ["refresh", "backend"],
  ])("shows, after a %s and until the answer, %s", async (button, shown) => {
    // arrange
    const { fetchFunction, answer } = answeringLater();
    await render(withUniversity(<Probe fetchFunction={fetchFunction} />, { copy: withBackend }));
    await screen.findByText("backend");

    // act
    await fireEvent.press(screen.getByRole("button", { name: button }));
    const waiting = screen.getByText(shown);
    answer();

    // assert
    expect(waiting).toBeTruthy();
    expect(await screen.findByText("backend")).toBeOnTheScreen();
  });
});
