import { render, screen } from "@testing-library/react-native";
import * as ReactNative from "react-native";

import { mattina, notte, type Theme } from "../theme/themes";
import { DemoLabel } from "./DemoLabel";

describe("DemoLabel", () => {
  it.each<[ReactNative.ColorSchemeName, Theme]>([
    ["light", mattina],
    ["dark", notte],
  ])("shows demo in the colours of the %s theme", async (colorScheme, theme) => {
    // arrange
    jest.spyOn(ReactNative, "useColorScheme").mockReturnValue(colorScheme);
    await render(<DemoLabel />);

    // act
    const label = screen.getByText("demo");

    // assert
    expect(label).toHaveStyle({ color: theme.colors.activeTint });
  });
});
