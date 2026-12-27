import { render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import * as ReactNative from "react-native";

import { withSafeArea } from "../testing/withSafeArea";
import { notte } from "../theme/themes";
import { BookletScreen } from "./booklet/BookletScreen";
import { MapsScreen } from "./maps/MapsScreen";
import { NewsScreen } from "./news/NewsScreen";
import { ServicesScreen } from "./services/ServicesScreen";

describe("the screens of the tabs", () => {
  it.each<[string, ComponentType]>([
    ["Servizi", ServicesScreen],
    ["News", NewsScreen],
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
    await render(withSafeArea(<NewsScreen />));

    // act
    const header = screen.getByRole("header", { name: "News" });

    // assert
    expect(header).toHaveStyle({ color: notte.colors.ink });
  });
});
