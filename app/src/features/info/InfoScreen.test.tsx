import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking } from "react-native";

import { withSafeArea } from "../../testing/withSafeArea";
import { withUniversity } from "../../testing/withUniversity";
import { InfoScreen } from "./InfoScreen";

describe("InfoScreen", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    // Linking is already a mock of the test setup, so its calls are cleared too.
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("shows the department, then the university, and never the demo label", async () => {
    // act
    await render(withSafeArea(withUniversity(<InfoScreen />)));

    // assert
    const headings = screen.getAllByRole("heading").map((heading) => heading.props.children);
    expect(headings).toEqual(["Dipartimento di Scienze", "Università di Esempio"]);
    expect(screen.getByText("Lunedì 9-12")).toBeTruthy();
    expect(screen.queryByText("demo")).toBeNull();
  });

  it("shows only address and website for offices without other contacts", async () => {
    // arrange
    const settings = { departmentId: "arts", degreeCourseId: null };

    // act
    await render(withSafeArea(withUniversity(<InfoScreen />, { settings })));

    // assert
    expect(screen.getAllByText("Indirizzo")).toHaveLength(2);
    expect(screen.getAllByText("Sito")).toHaveLength(2);
    expect(screen.queryByText("Telefono")).toBeNull();
    expect(screen.queryByText("Email")).toBeNull();
    expect(screen.queryByText("Orari")).toBeNull();
  });

  it.each([
    ["opens the phone", () => Promise.resolve()],
    ["keeps the contact on screen when the device cannot call", () => Promise.reject(new Error())],
  ])("%s", async (_case, openUrl) => {
    // arrange
    const openURL = jest.spyOn(Linking, "openURL").mockImplementation(openUrl);
    await render(withSafeArea(withUniversity(<InfoScreen />)));

    // act
    await fireEvent.press(screen.getByRole("link", { name: "Telefono, +39 000 0000001" }));

    // assert
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(openURL).toHaveBeenCalledWith("tel:+390000000001");
    expect(screen.getByText("+39 000 0000001")).toBeTruthy();
  });
});
