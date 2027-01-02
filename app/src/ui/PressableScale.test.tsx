import { fireEvent, render, screen } from "@testing-library/react-native";
import { Animated, Text } from "react-native";

import { PRESSED_SCALE } from "./animation";
import { PressableScale } from "./PressableScale";

describe("PressableScale", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ["shrinks while pressed", "pressIn", PRESSED_SCALE],
    ["springs back when let go", "pressOut", 1],
  ])("%s, and passes the event on", async (_case, event, scale) => {
    // arrange
    const spring = jest.spyOn(Animated, "spring");
    const handler = jest.fn();
    const handlers = event === "pressIn" ? { onPressIn: handler } : { onPressOut: handler };
    await render(
      <PressableScale role="button" aria-label="Press me" {...handlers}>
        <Text>Press me</Text>
      </PressableScale>,
    );

    // act
    await fireEvent(screen.getByRole("button", { name: "Press me" }), event);

    // assert
    expect(spring).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: scale }),
    );
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
