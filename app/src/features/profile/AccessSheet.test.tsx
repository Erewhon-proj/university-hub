import { fireEvent, render, screen } from "@testing-library/react-native";

import { withSafeArea } from "../../testing/withSafeArea";
import { withSettings } from "../../testing/withSettings";
import { ProfileScreen } from "./ProfileScreen";
import { letSheetClose } from "../../testing/sheet";

/** Opens the profile with the given level and presses its account button. */
async function openSheet(accessLevel: "guest" | "verified", button: string) {
  await render(withSafeArea(withSettings(<ProfileScreen />, { accessLevel })));
  await fireEvent.press(screen.getByRole("button", { name: button }));
}

describe("AccessSheet", () => {
  // Some tests run a sheet's animation on fake timers.
  afterEach(() => {
    jest.useRealTimers();
  });

  it("makes a guest verified through the simulated verification", async () => {
    // arrange
    await openSheet("guest", "Accedi");

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Verificati con l'email" }));
    await fireEvent.press(screen.getByRole("button", { name: "Simula la verifica" }));

    // assert
    expect(screen.getByRole("header", { name: "Verificato" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Gestisci l'account" })).toBeTruthy();
  });

  it("makes a verified user a guest again with Esci", async () => {
    // arrange
    await openSheet("verified", "Gestisci l'account");

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Esci" }));

    // assert
    expect(screen.getByRole("header", { name: "Ospite" })).toBeTruthy();
  });

  it("goes back to the levels from the verification page with Annulla", async () => {
    // arrange
    await openSheet("guest", "Accedi");
    await fireEvent.press(screen.getByRole("button", { name: "Verificati con l'email" }));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Annulla" }));

    // assert
    expect(screen.getByText("Ufficiale dell'ateneo")).toBeTruthy();
  });

  it("marks the current level and the official one as not active, which has no button", async () => {
    // act
    await openSheet("guest", "Accedi");

    // assert
    expect(screen.getByText("Attuale")).toBeTruthy();
    expect(screen.getByText("Non attivo")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Ufficiale/ })).toBeNull();
  });

  it.each([
    ["guest", "Accedi", "Continua come ospite"],
    ["verified", "Gestisci l'account", "Chiudi"],
  ] as const)("closes for a %s with its close button", async (level, open, close) => {
    // arrange
    jest.useFakeTimers();
    await openSheet(level, open);

    // act
    await fireEvent.press(screen.getByRole("button", { name: close }));
    await letSheetClose();

    // assert
    expect(screen.queryByText("Ufficiale dell'ateneo")).toBeNull();
  });
});
