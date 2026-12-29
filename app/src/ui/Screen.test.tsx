import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";

import { withSafeArea } from "../testing/withSafeArea";
import { Screen, TAB_BAR_SPACE } from "./Screen";

describe("Screen", () => {
  it.each([0, 34])(
    "leaves the tab bar space plus a bottom inset of %i free at the end of the page",
    async (bottomInset) => {
      // arrange
      await render(withSafeArea(<Screen title="Home" />, bottomInset));

      // act
      // The title sits in its row, inside the content of the scrolling page, which holds the
      // padding.
      const page = screen.getByRole("header", { name: "Home" }).parent?.parent?.parent;
      const contentStyle = StyleSheet.flatten(page?.props.contentContainerStyle);

      // assert
      expect(contentStyle).toMatchObject({ paddingBottom: TAB_BAR_SPACE + bottomInset });
    },
  );

  it("shows no back button without onBack", async () => {
    // act
    await render(withSafeArea(<Screen title="Home" />));

    // assert
    expect(screen.queryByRole("button", { name: "Indietro" })).toBeNull();
  });

  it("calls onBack when its back button is pressed", async () => {
    // arrange
    const onBack = jest.fn();
    await render(withSafeArea(<Screen title="Profilo" onBack={onBack} />));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Indietro" }));

    // assert
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["without a cover", undefined],
    ["over the cover", <Text key="cover">picture</Text>],
  ])("shows the heading in place of the title %s", async (_case, cover) => {
    // act
    await render(
      withSafeArea(<Screen title="Home" heading={<Text>switcher</Text>} cover={cover} />),
    );

    // assert
    expect(screen.getByText("switcher")).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Home" })).toBeNull();
  });

  it("lays the title over the cover when there is one", async () => {
    // act
    await render(withSafeArea(<Screen title="Home" cover={<Text>picture</Text>} />));

    // assert
    expect(screen.getByRole("header", { name: "Home" })).toBeTruthy();
    expect(screen.getByText("picture")).toBeTruthy();
  });
});
