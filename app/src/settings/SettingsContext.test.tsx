import { fireEvent, render, screen } from "@testing-library/react-native";
import * as Localization from "expo-localization";
import { Pressable, Text } from "react-native";

import { SETTINGS_KEY } from "../lib/storage/settingsStorage";
import type { KeyValueStore } from "../lib/storage/keyValueStore";
import { fakeStore } from "../testing/fakeStore";
import { DEFAULT_SETTINGS } from "./settings";
import { SettingsProvider, useSettings } from "./SettingsContext";

/** Shows the theme and the language, and chooses Notte when pressed. */
function ThemeProbe() {
  const { settings, language, updateSettings } = useSettings();
  return (
    <Pressable role="button" onPress={() => updateSettings({ theme: "notte" })}>
      <Text>{`${settings.theme} ${language}`}</Text>
    </Pressable>
  );
}

describe("SettingsProvider", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows a change at once and stores it", async () => {
    // arrange
    const store = fakeStore();
    await render(
      <SettingsProvider initial={{ ...DEFAULT_SETTINGS, language: "en" }} store={store}>
        <ThemeProbe />
      </SettingsProvider>,
    );

    // act
    await fireEvent.press(screen.getByRole("button"));

    // assert
    expect(screen.getByText("notte en")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}")).toMatchObject({ theme: "notte" });
  });

  it("keeps a change on screen when storing it fails", async () => {
    // arrange
    const store: KeyValueStore = {
      ...fakeStore(),
      setItem: () => Promise.reject(new Error("storage is full")),
    };
    await render(
      <SettingsProvider initial={{ ...DEFAULT_SETTINGS, language: "en" }} store={store}>
        <ThemeProbe />
      </SettingsProvider>,
    );

    // act
    await fireEvent.press(screen.getByRole("button"));

    // assert
    expect(screen.getByText("notte en")).toBeTruthy();
  });

  it("uses English when the device gives no language", async () => {
    // arrange
    const [deviceLocale] = Localization.getLocales();
    jest
      .spyOn(Localization, "getLocales")
      .mockReturnValue([{ ...deviceLocale, languageCode: null }]);

    // act
    await render(
      <SettingsProvider initial={DEFAULT_SETTINGS} store={fakeStore()}>
        <ThemeProbe />
      </SettingsProvider>,
    );

    // assert
    expect(screen.getByText("automatic en")).toBeTruthy();
  });
});
