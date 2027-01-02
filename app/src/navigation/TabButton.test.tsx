import { render, screen, userEvent } from "@testing-library/react-native";

import { TabButton } from "./TabButton";
import { fixedTabs } from "./tabs";

const servicesTab = fixedTabs[1];

describe("TabButton", () => {
  it.each([true, false])("with focus %p tells whether it is selected", async (isFocused) => {
    // arrange
    await render(<TabButton tab={servicesTab} isFocused={isFocused} />);

    // act
    const tab = screen.queryByRole("tab", { name: "Servizi", selected: isFocused });

    // assert
    expect(tab).toBeTruthy();
  });

  it("calls its handler when pressed", async () => {
    // arrange
    const onPress = jest.fn();
    await render(<TabButton tab={servicesTab} onPress={onPress} />);

    // act
    await userEvent.press(screen.getByRole("tab", { name: "Servizi" }));

    // assert
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
