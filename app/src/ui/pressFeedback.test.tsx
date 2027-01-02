import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { Animated } from "react-native";

import { withSettings } from "../testing/withSettings";
import { PRESSED_SCALE } from "./animation";
import { InfoButton } from "./InfoSheet";
import { SheetButton } from "./Sheet";

// The buttons shared by many pages answer a press with the same animation as the rest.
describe("the press feedback of shared buttons", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each<[string, ReactElement, string]>([
    ["the info button", <InfoButton key="info" onPress={() => {}} />, "Informazioni"],
    ["a sheet button", <SheetButton key="sheet" label="Fatto" onPress={() => {}} />, "Fatto"],
  ])("%s shrinks while pressed", async (_case, button, name) => {
    // arrange
    const spring = jest.spyOn(Animated, "spring");
    await render(withSettings(button));

    // act
    await fireEvent(screen.getByRole("button", { name }), "pressIn");

    // assert
    expect(spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: PRESSED_SCALE }),
    );
  });
});
