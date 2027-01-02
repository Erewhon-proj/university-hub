import { fireEvent, render, screen } from "@testing-library/react-native";

import { withCover } from "../../testing/withCover";
import { withSafeArea } from "../../testing/withSafeArea";
import { HomeScreen } from "./HomeScreen";
import { letSheetClose } from "../../testing/sheet";

describe("HomeScreen", () => {
  // Some tests run a sheet's animation on fake timers.
  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the switcher in place of its title, also when no university is chosen", async () => {
    // arrange
    await render(withSafeArea(<HomeScreen />));

    // act
    const name = "Cambia ateneo o dipartimento, Nessun ateneo scelto";
    const switcher = screen.queryByRole("button", { name });

    // assert
    expect(switcher).toBeTruthy();
    expect(screen.queryByRole("header", { name: "Home" })).toBeNull();
  });

  it("has the link to the profile", async () => {
    // arrange
    await render(withSafeArea(<HomeScreen />));

    // act
    const link = screen.queryByRole("link", { name: "Profilo" });

    // assert
    expect(link).toBeTruthy();
  });

  it("opens the cover choices from the cover and changes the cover there", async () => {
    // arrange
    await render(withSafeArea(withCover(<HomeScreen />)));
    await fireEvent.press(screen.getByRole("button", { name: "Cambia copertina" }));

    // act
    await fireEvent.press(screen.getByRole("radio", { name: "Città" }));

    // assert
    expect(screen.getByRole("radio", { name: "Città", checked: true })).toBeTruthy();
    // One in the choices, and now one on Home.
    expect(screen.getAllByTestId("cover-art-city", { includeHiddenElements: true })).toHaveLength(
      2,
    );
  });

  it("closes the cover choices with Fatto", async () => {
    // arrange
    jest.useFakeTimers();
    await render(withSafeArea(withCover(<HomeScreen />)));
    await fireEvent.press(screen.getByRole("button", { name: "Cambia copertina" }));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Fatto" }));
    await letSheetClose();

    // assert
    expect(screen.queryByRole("radio", { name: "Città" })).toBeNull();
  });
});
