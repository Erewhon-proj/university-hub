import { render, screen } from "@testing-library/react-native";

import { HomeScreen } from "./HomeScreen";

describe("HomeScreen", () => {
  it("shows the name of the app", async () => {
    // arrange
    await render(<HomeScreen />);

    // act
    const title = screen.getByText("University Hub");

    // assert
    expect(title).toBeTruthy();
  });
});
