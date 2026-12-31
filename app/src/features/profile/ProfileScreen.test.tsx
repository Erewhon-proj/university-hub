import { fireEvent, render, screen } from "@testing-library/react-native";

import { SETTINGS_KEY } from "../../lib/storage/settingsStorage";
import { fakeStore } from "../../testing/fakeStore";
import { withSafeArea } from "../../testing/withSafeArea";
import { withCover } from "../../testing/withCover";
import { withSettings } from "../../testing/withSettings";
import { withUniversity } from "../../testing/withUniversity";
import { ProfileScreen } from "./ProfileScreen";

/** The settings the profile has stored in the fake store. */
function storedSettings(store: ReturnType<typeof fakeStore>): unknown {
  return JSON.parse(store.saved.get(SETTINGS_KEY) ?? "{}");
}

describe("ProfileScreen", () => {
  it.each([
    ["a guest", "guest", "Ospite", "Accedi"],
    ["a verified user", "verified", "Verificato", "Gestisci l'account"],
  ] as const)(
    "shows the level and the account button for %s",
    async (_case, accessLevel, level, accountButton) => {
      // act
      await render(withSafeArea(withSettings(<ProfileScreen />, { accessLevel })));

      // assert
      expect(screen.getByRole("header", { name: level })).toBeTruthy();
      expect(screen.getByRole("button", { name: accountButton })).toBeTruthy();
      expect(screen.getAllByText("Nessun ateneo scelto")).toHaveLength(2);
    },
  );

  it("shows the name of the university and opens the choice from its row", async () => {
    // arrange
    jest.useFakeTimers();
    await render(withSafeArea(withUniversity(<ProfileScreen />)));
    expect(screen.getAllByText("Università di Esempio")).toHaveLength(2);

    // act
    await fireEvent.press(screen.getByRole("button", { name: /^Il mio ateneo/ }));

    // assert
    expect(screen.getByRole("heading", { name: "Dove studi" })).toBeTruthy();
    jest.useRealTimers();
  });

  it("opens the bar panel from its row", async () => {
    // arrange
    await render(withSafeArea(withSettings(<ProfileScreen />)));

    // act
    await fireEvent.press(screen.getByRole("button", { name: /^Barra in basso/ }));

    // assert
    expect(screen.getByRole("heading", { name: "Barra in basso" })).toBeTruthy();
  });

  it("opens the access levels from the account button", async () => {
    // arrange
    await render(withSafeArea(withSettings(<ProfileScreen />)));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Accedi" }));

    // assert
    expect(screen.getByRole("heading", { name: "Accedi" })).toBeTruthy();
  });

  it("chooses a theme and stores it", async () => {
    // arrange
    const store = fakeStore();
    await render(withSafeArea(withSettings(<ProfileScreen />, {}, store)));

    // act
    await fireEvent.press(screen.getByRole("radio", { name: "Notte" }));

    // assert
    expect(screen.getByRole("radio", { name: "Notte", checked: true })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Automatico", checked: false })).toBeTruthy();
    expect(storedSettings(store)).toMatchObject({ theme: "notte" });
  });

  it("changes the language of the texts at once", async () => {
    // arrange
    await render(withSafeArea(withSettings(<ProfileScreen />)));

    // act
    await fireEvent.press(screen.getByRole("radio", { name: "English" }));

    // assert
    expect(screen.getByRole("heading", { name: "Appearance" })).toBeTruthy();
    expect(screen.getByRole("header", { name: "Guest" })).toBeTruthy();
  });

  it("stores the backend address normalized", async () => {
    // arrange
    const store = fakeStore();
    await render(withSafeArea(withSettings(<ProfileScreen />, {}, store)));

    // act
    await fireEvent.changeText(screen.getByLabelText("Indirizzo del backend"), " hub.test:8000/ ");
    await fireEvent.press(screen.getByRole("button", { name: "Salva" }));

    // assert
    expect(screen.getByLabelText("Indirizzo del backend")).toHaveDisplayValue(
      "http://hub.test:8000",
    );
    expect(screen.getByText("Salvato")).toBeTruthy();
    expect(storedSettings(store)).toMatchObject({ backendAddress: "http://hub.test:8000" });
  });

  it("does not store the default backend address when it is saved without a change", async () => {
    // arrange
    const store = fakeStore();
    await render(withSafeArea(withSettings(<ProfileScreen />, {}, store)));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Salva" }));

    // assert
    expect(screen.getByText("Salvato")).toBeTruthy();
    expect(storedSettings(store)).toMatchObject({ backendAddress: null });
  });

  it("refuses an empty backend address and keeps the saved one", async () => {
    // arrange
    const store = fakeStore();
    await render(withSafeArea(withSettings(<ProfileScreen />, {}, store)));

    // act
    await fireEvent.changeText(screen.getByLabelText("Indirizzo del backend"), "   ");
    await fireEvent.press(screen.getByRole("button", { name: "Salva" }));

    // assert
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Scrivi un indirizzo, per esempio 192.168.1.5:8000.",
    );
    expect(store.saved.has(SETTINGS_KEY)).toBe(false);
  });

  it("offers the cover choices in Aspetto, with the chosen one marked", async () => {
    // act
    await render(withSafeArea(withSettings(withCover(<ProfileScreen />, { choice: "hills" }))));

    // assert
    expect(screen.getByText("Copertina")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Colline", checked: true })).toBeTruthy();
  });
});
