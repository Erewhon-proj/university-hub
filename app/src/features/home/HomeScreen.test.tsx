import { render, screen } from "@testing-library/react-native";

import { withSafeArea } from "../../testing/withSafeArea";
import { HomeScreen } from "./HomeScreen";

describe("HomeScreen", () => {
  it("shows its title as a header", async () => {
    // arrange
    await render(withSafeArea(<HomeScreen />));

    // act
    const title = screen.queryByRole("header", { name: "Home" });

    // assert
    expect(title).toBeTruthy();
  });
});
