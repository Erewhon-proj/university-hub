import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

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

/** Shows where the loaded data came from, with no copy kept on the device. */
function Probe({ fetchFunction }: { fetchFunction: FetchFunction }) {
  const { result } = useDepartmentData(loadSpotted, fetchFunction, null);
  return <Text>{result === "loading" ? "loading" : result.source}</Text>;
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
