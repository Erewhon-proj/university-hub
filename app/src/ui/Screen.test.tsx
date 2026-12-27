import { render, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { withSafeArea } from "../testing/withSafeArea";
import { Screen, TAB_BAR_SPACE } from "./Screen";

describe("Screen", () => {
  it.each([0, 34])(
    "leaves the tab bar space plus a bottom inset of %i free at the end of the page",
    async (bottomInset) => {
      // arrange
      await render(withSafeArea(<Screen title="Home" />, bottomInset));

      // act
      // The title sits in the content of the scrolling page, which holds the padding.
      const page = screen.getByRole("header", { name: "Home" }).parent?.parent;
      const contentStyle = StyleSheet.flatten(page?.props.contentContainerStyle);

      // assert
      expect(contentStyle).toMatchObject({ paddingBottom: TAB_BAR_SPACE + bottomInset });
    },
  );
});
