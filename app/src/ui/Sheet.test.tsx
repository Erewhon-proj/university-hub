import { act, render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { Animated, Dimensions, StyleSheet, Text } from "react-native";

import { letSheetClose } from "../testing/sheet";
import { PageSheet, Sheet } from "./Sheet";

type AnySheet = ComponentType<{ visible: boolean; onClose: () => void; children: string }>;

const SHEETS: [string, AnySheet][] = [
  ["Sheet", ({ children, ...props }) => <Sheet {...props}>{<Text>{children}</Text>}</Sheet>],
  [
    "PageSheet",
    ({ children, ...props }) => <PageSheet {...props}>{<Text>{children}</Text>}</PageSheet>,
  ],
];

/** The flat style of a part of the sheet, found by its test id. */
function styleOf(testID: string) {
  const part = screen.getByTestId(testID, { includeHiddenElements: true });
  return StyleSheet.flatten(part.props.style) as {
    opacity: number;
    transform: { translateY: number }[];
  };
}

/** Runs the opening spring to its end. */
async function letSheetOpen() {
  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
}

describe.each(SHEETS)("%s", (_name, SheetUnderTest) => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("starts with the page undimmed and the panel below the window, and springs both open", async () => {
    // arrange
    const spring = jest.spyOn(Animated, "spring");

    // act
    await render(
      <SheetUnderTest visible onClose={() => {}}>
        Content
      </SheetUnderTest>,
    );

    // assert
    expect(styleOf("sheet-backdrop").opacity).toBe(0);
    expect(styleOf("sheet-panel").transform).toEqual([
      { translateY: Dimensions.get("window").height },
    ]);
    expect(spring).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 1 }));
  });

  it("stays on the page while it closes, and leaves once its panel has gone down", async () => {
    // arrange
    const onClose = jest.fn();
    await render(
      <SheetUnderTest visible onClose={onClose}>
        Content
      </SheetUnderTest>,
    );
    await letSheetOpen();

    // act
    await screen.rerender(
      <SheetUnderTest visible={false} onClose={onClose}>
        Content
      </SheetUnderTest>,
    );
    const whileClosing = screen.queryByText("Content");
    await letSheetClose();

    // assert
    expect(whileClosing).not.toBeNull();
    expect(screen.queryByText("Content")).toBeNull();
  });
});
