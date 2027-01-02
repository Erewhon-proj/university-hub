import { fireEvent, render, screen } from "@testing-library/react-native";
import { StyleSheet, Text } from "react-native";

import { withSafeArea } from "../testing/withSafeArea";
import { Screen, TAB_BAR_SPACE } from "./Screen";

/** Whether an element sits inside a scrolling view of the page. */
function scrolls(element: { type: unknown; parent: unknown } | null): boolean {
  let current = element;
  while (current !== null) {
    if (current.type === "RCTScrollView") {
      return true;
    }
    current = current.parent as typeof current;
  }
  return false;
}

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

  it("keeps the header out of the scrolling page, under the title", async () => {
    // act
    await render(
      withSafeArea(
        <Screen title="Servizi" header={<Text>Search</Text>}>
          <Text>Entries</Text>
        </Screen>,
      ),
    );

    // assert
    expect(scrolls(screen.getByRole("header", { name: "Servizi" }))).toBe(false);
    expect(scrolls(screen.getByText("Search"))).toBe(false);
    expect(scrolls(screen.getByText("Entries"))).toBe(true);
  });

  it.each([0, 34])(
    "keeps the footer out of the scrolling page, above the tab bar and a bottom inset of %i",
    async (bottomInset) => {
      // arrange
      await render(
        withSafeArea(
          <Screen title="Spotted" footer={<Text>Write</Text>}>
            <Text>Posts</Text>
          </Screen>,
          bottomInset,
        ),
      );

      // act
      const footer = screen.getByText("Write");
      const footerStyle = StyleSheet.flatten(footer.parent?.props.style);

      // assert
      expect(scrolls(footer)).toBe(false);
      expect(scrolls(screen.getByText("Posts"))).toBe(true);
      expect(footerStyle).toMatchObject({ paddingBottom: TAB_BAR_SPACE + bottomInset });
    },
  );

  it.each([
    ["a main page", undefined, true],
    ["a page with a back button", () => {}, false],
  ])("shows the profile button on %s: %s", async (_case, onBack, shown) => {
    // act
    await render(withSafeArea(<Screen title="Notizie" onBack={onBack} />));

    // assert
    const profile = screen.queryByRole("link", { name: "Profilo" });
    expect(profile !== null).toBe(shown);
  });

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
