import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { makeService } from "../../testing/sampleCatalogue";
import { CATEGORY_COLORS } from "./catalogueRules";
import { LOGO_BACKGROUND, ServiceIcon } from "./ServiceIcon";

const LOGO = "https://www.example.org/logo.png";

/** The logo drawn, if any. The icon is hidden from screen readers, so it has a test id. */
function logoImage() {
  return screen.queryByTestId("service-logo", { includeHiddenElements: true });
}

describe("ServiceIcon", () => {
  it.each([
    ["the logo of a service that has one", LOGO, true],
    ["the symbol of a service without a logo", null, false],
  ])("draws %s", async (_case, logo, drawn) => {
    // act
    await render(<ServiceIcon service={makeService({ logo })} locked={false} />);

    // assert
    expect(logoImage() !== null).toBe(drawn);
  });

  it.each([
    ["white behind a logo", LOGO, LOGO_BACKGROUND],
    ["the colour of its category behind a symbol", null, CATEGORY_COLORS.study],
  ])("draws %s", async (_case, logo, background) => {
    // act
    await render(<ServiceIcon service={makeService({ logo, category: "study" })} locked={false} />);

    // assert
    const icon = screen.getByTestId("service-icon", { includeHiddenElements: true });
    expect(StyleSheet.flatten(icon.props.style).backgroundColor).toBe(background);
  });

  it("draws the symbol when the logo does not load", async () => {
    // arrange
    await render(<ServiceIcon service={makeService({ logo: LOGO })} locked={false} />);

    // act
    const image = logoImage();
    if (image === null) {
      throw new Error("The logo is not drawn.");
    }
    await fireEvent(image, "error");

    // assert
    expect(logoImage()).toBeNull();
  });
});
