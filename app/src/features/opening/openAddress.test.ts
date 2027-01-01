import { Linking } from "react-native";

import { openFirst } from "./openAddress";

const FIRST = "https://play.google.com/store/apps/details?id=org.example.campus";
const SECOND = "https://campus.example.org/";

describe("openFirst", () => {
  // The preset of jest-expo makes `Linking.openURL` a mock already, which keeps its calls.
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each<[string, readonly string[], number, boolean, string[]]>([
    ["opens the first address the phone opens", [FIRST, SECOND], 0, true, [FIRST]],
    ["tries the next address when one is refused", [FIRST, SECOND], 1, true, [FIRST, SECOND]],
    ["tells when no address opens", [FIRST, SECOND], 2, false, [FIRST, SECOND]],
    ["opens nothing with no addresses", [], 0, false, []],
  ])("%s", async (_case, urls, refused, opened, tried) => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL");
    for (let index = 0; index < refused; index += 1) {
      openUrl.mockRejectedValueOnce(new Error("No Activity found"));
    }
    openUrl.mockResolvedValue(undefined);

    // act
    const result = await openFirst(urls);

    // assert
    expect(result).toBe(opened);
    expect(openUrl.mock.calls.map(([url]) => url)).toEqual(tried);
  });
});
