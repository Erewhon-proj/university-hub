import { renderHook } from "@testing-library/react-native";
import * as ReactNative from "react-native";
import { renderToString } from "react-dom/server";

import { useDeviceColorScheme } from "./useDeviceColorScheme.web";

function SchemeName() {
  return useDeviceColorScheme();
}

describe("useDeviceColorScheme on the web", () => {
  beforeEach(() => {
    jest.spyOn(ReactNative, "useColorScheme").mockReturnValue("dark");
  });

  it("uses the light scheme in a page rendered ahead of time", () => {
    // arrange
    const page = <SchemeName />;

    // act
    const html = renderToString(page);

    // assert
    expect(html).toBe("light");
  });

  it("uses the device scheme once the page has started", async () => {
    // arrange
    // The device is dark: see beforeEach.

    // act
    const { result } = await renderHook(useDeviceColorScheme);

    // assert
    expect(result.current).toBe("dark");
  });
});
