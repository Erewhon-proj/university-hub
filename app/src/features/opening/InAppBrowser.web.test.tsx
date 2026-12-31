import { render } from "@testing-library/react-native";
import { Linking } from "react-native";

import { InAppBrowser, openInBrowser } from "./InAppBrowser.web";

describe("the in-app browser on the web", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens an address in a new tab, and never shows the in-app browser", () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    const show = jest.fn();

    // act
    openInBrowser("https://site.example.test", show);

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://site.example.test");
    expect(show).not.toHaveBeenCalled();
  });

  it("draws nothing", async () => {
    // act
    const { toJSON } = await render(
      <InAppBrowser
        page={{ url: "https://site.example.test", info: null, serviceId: null }}
        onClose={() => {}}
      />,
    );

    // assert
    expect(toJSON()).toBeNull();
  });
});
