import { Linking, Platform } from "react-native";

import { openApp } from "./openApp";

const APP = { android: "org.example.campus", ios: "123" };
const SITE = "https://campus.example.org/";

describe("openApp on iOS", () => {
  // The preset of jest-expo makes `Linking.openURL` a mock already, which keeps its calls.
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each<[string, number, boolean, string[]]>([
    ["opens the App Store page of the app", 0, true, ["https://apps.apple.com/app/id123"]],
    [
      "opens the site when the store is refused",
      1,
      true,
      ["https://apps.apple.com/app/id123", SITE],
    ],
  ])("%s", async (_case, refused, opened, tried) => {
    // arrange
    jest.replaceProperty(Platform, "OS", "ios");
    const openUrl = jest.spyOn(Linking, "openURL");
    for (let index = 0; index < refused; index += 1) {
      openUrl.mockRejectedValueOnce(new Error("Cannot open"));
    }
    openUrl.mockResolvedValue(undefined);

    // act
    const result = await openApp(APP, SITE);

    // assert
    expect(result).toBe(opened);
    expect(openUrl.mock.calls.map(([url]) => url)).toEqual(tried);
  });
});
