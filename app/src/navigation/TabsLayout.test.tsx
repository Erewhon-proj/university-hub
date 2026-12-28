import { screen, userEvent } from "@testing-library/react-native";
import { renderRouter } from "expo-router/testing-library";

import TabsLayout from "../../app/(tabs)/_layout";
import { BookletScreen } from "../features/booklet/BookletScreen";
import { HomeScreen } from "../features/home/HomeScreen";
import { MapsScreen } from "../features/maps/MapsScreen";
import { NewsScreen } from "../features/news/NewsScreen";
import { ProfileScreen } from "../features/profile/ProfileScreen";
import { ServicesScreen } from "../features/services/ServicesScreen";
import { withSettings } from "../testing/withSettings";

const screens = {
  "(tabs)/index": HomeScreen,
  "(tabs)/services": ServicesScreen,
  "(tabs)/news": NewsScreen,
  "(tabs)/maps": MapsScreen,
  "(tabs)/booklet": BookletScreen,
  "(tabs)/profile": ProfileScreen,
};

const routes = { "(tabs)/_layout": TabsLayout, ...screens };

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

  it("names the tabs in English when English is chosen", async () => {
    // arrange
    const englishTabs = () => withSettings(<TabsLayout />, { language: "en" });

    // act
    await renderRouter({ "(tabs)/_layout": englishTabs, ...screens }, { initialUrl: "/" });

    // assert
    const english = ["Home", "Services", "News", "Maps", "Booklet"];
    const found = english.filter((name) => screen.queryByRole("tab", { name }) !== null);
    expect(found).toEqual(english);
  });

  it("opens the profile from Home with no tab selected", async () => {
    // arrange
    await renderRouter(routes, { initialUrl: "/" });

    // act
    await userEvent.press(screen.getByRole("link", { name: "Profilo" }));

    // assert
    expect(await screen.findByRole("header", { name: "Ospite" })).toBeTruthy();
    expect(screen.getAllByRole("tab")).toHaveLength(5);
    expect(screen.queryByRole("tab", { selected: true })).toBeNull();
  });

  it("goes back to Home from the profile", async () => {
    // arrange
    await renderRouter(routes, { initialUrl: "/" });
    await userEvent.press(screen.getByRole("link", { name: "Profilo" }));
    await screen.findByRole("header", { name: "Ospite" });

    // act
    await userEvent.press(screen.getByRole("button", { name: "Indietro" }));

    // assert
    expect(await screen.findByRole("header", { name: "Home" })).toBeTruthy();
  });
});
