import { render, screen } from "@testing-library/react-native";

import { HomeScreen } from "./HomeScreen";

describe("HomeScreen", () => {
  it("shows its title as a header", async () => {
    // arrange
    await render(<HomeScreen />);

    // act
    const title = screen.queryByRole("header", { name: "Home" });

    // assert
    expect(title).toBeTruthy();
  });
});
