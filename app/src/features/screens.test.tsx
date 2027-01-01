import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import * as ReactNative from "react-native";

import { answeringPaths } from "../testing/fakeBackend";
import { makeModuleService } from "../testing/sampleCatalogue";
import { sampleUniversity } from "../testing/sampleUniversity";
import { withCatalogue } from "../testing/withCatalogue";
import { withSafeArea } from "../testing/withSafeArea";
import { notte } from "../theme/themes";
import { BookletScreen } from "./booklet/BookletScreen";
import { MapsScreen } from "./maps/MapsScreen";
import { ServicesScreen } from "./services/ServicesScreen";

describe("the screens of the tabs", () => {
  it.each<[string, ComponentType]>([
    ["Servizi", ServicesScreen],
    ["Mappe", MapsScreen],
    ["Libretto", BookletScreen],
  ])("the %s screen shows its title as a header", async (title, Component) => {
    // arrange
    await render(withSafeArea(<Component />));

    // act
    const header = screen.queryByRole("header", { name: title });

    // assert
    expect(header).toBeTruthy();
  });

  it("use the dark theme when the device is dark", async () => {
    // arrange
    jest.spyOn(ReactNative, "useColorScheme").mockReturnValue("dark");
    await render(withSafeArea(<MapsScreen />));

    // act
    const header = screen.getByRole("header", { name: "Mappe" });

    // assert
    expect(header).toHaveStyle({ color: notte.colors.ink });
  });

  it.each<[string, ComponentType, string]>([["Mappe", MapsScreen, "maps"]])(
    "the %s screen opens the info sheet of its module",
    async (_title, Component, module) => {
      // arrange
      jest.useFakeTimers();
      const service = makeModuleService(module, {
        description: { it: "Il modulo.", en: "The module." },
      });
      await render(
        withSafeArea(
          withCatalogue(<Component />, {
            copy: { ...sampleUniversity, backend: "http://index.test" },
            fetchFunction: answeringPaths({ "/v1/departments/science/services": [service] }),
          }),
        ),
      );

      // act
      await fireEvent.press(await screen.findByRole("button", { name: "Informazioni" }));

      // assert
      expect(screen.getByText("Il modulo.")).toBeTruthy();
      jest.useRealTimers();
    },
  );
});
