import { openApplication } from "expo-intent-launcher";
import { Linking } from "react-native";

import { openApp } from "./openApp.android";

jest.mock("expo-intent-launcher", () => ({ openApplication: jest.fn() }));

const SITE = "https://campus.example.org/";
const STORE = "https://play.google.com/store/apps/details?id=org.example.campus";
const notInstalled = () => {
  throw new Error("Package not found");
};

describe("openApp on Android", () => {
  // The preset of jest-expo makes `Linking.openURL` a mock already, which keeps its calls.
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.mocked(openApplication).mockReset();
  });

  it.each<[string, string | null, (() => void) | null, number, boolean, string[]]>([
    ["starts the installed app", "org.example.campus", null, 0, true, []],
    [
      "opens the Play Store page of an app not installed",
      "org.example.campus",
      notInstalled,
      0,
      true,
      [STORE],
    ],
    [
      "opens the site when the store is refused",
      "org.example.campus",
      notInstalled,
      1,
      true,
      [STORE, SITE],
    ],
    ["tells when nothing opens", "org.example.campus", notInstalled, 2, false, [STORE, SITE]],
    ["opens the site of an app not on Android", null, null, 0, true, [SITE]],
  ])("%s", async (_case, android, launch, refused, opened, tried) => {
    // arrange
    if (launch !== null) {
      jest.mocked(openApplication).mockImplementation(launch);
    }
    const openUrl = jest.spyOn(Linking, "openURL");
    for (let index = 0; index < refused; index += 1) {
      openUrl.mockRejectedValueOnce(new Error("No Activity found"));
    }
    openUrl.mockResolvedValue(undefined);

    // act
    const result = await openApp({ android, ios: "123" }, SITE);

    // assert
    expect(result).toBe(opened);
    expect(openUrl.mock.calls.map(([url]) => url)).toEqual(tried);
    expect(openApplication).toHaveBeenCalledTimes(android === null ? 0 : 1);
  });
});
