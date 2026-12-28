import { fireEvent, render, screen } from "@testing-library/react-native";

import { texts } from "../texts";
import { ErrorBox } from "./ErrorBox";

describe("ErrorBox", () => {
  it("announces the error with its message", async () => {
    // arrange
    await render(<ErrorBox onRetry={() => {}} />);

    // act
    const alert = screen.getByRole("alert");

    // assert
    expect(alert).toHaveTextContent(texts.it.dataSource.error);
  });

  it("loads again when Riprova is pressed", async () => {
    // arrange
    const onRetry = jest.fn();
    await render(<ErrorBox onRetry={onRetry} />);

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Riprova" }));

    // assert
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
