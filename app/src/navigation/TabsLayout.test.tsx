import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import TabsLayout from "../../app/(tabs)/_layout";
import { BookletScreen } from "../features/booklet/BookletScreen";
import { HomeScreen } from "../features/home/HomeScreen";
import { MapsScreen } from "../features/maps/MapsScreen";
import { NewsScreen } from "../features/news/NewsScreen";
import { ServicesScreen } from "../features/services/ServicesScreen";

const routes = {
  "(tabs)/_layout": TabsLayout,
  "(tabs)/index": HomeScreen,
  "(tabs)/services": ServicesScreen,
  "(tabs)/news": NewsScreen,
  "(tabs)/maps": MapsScreen,
  "(tabs)/booklet": BookletScreen,
};

describe("the tab bar", () => {
  it.each<[string, string]>([
    ["Servizi", "/"],
    ["News", "/"],
    ["Mappe", "/"],
    ["Libretto", "/"],
    ["Home", "/news"],
  ])("the %s tab opens its screen and becomes selected", async (name, startUrl) => {
    // arrange
    await renderRouter(routes, { initialUrl: startUrl });

    // act
    await userEvent.press(screen.getByRole("tab", { name }));

    // assert
    expect(await screen.findByRole("header", { name })).toBeTruthy();
    expect(screen.getByRole("tab", { name, selected: true })).toBeTruthy();
    expect(screen.getAllByRole("tab")).toHaveLength(5);
  });
});
