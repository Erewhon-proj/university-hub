import { act, fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Text } from "react-native";

import { copyText } from "../../lib/clipboard";
import { failingNetwork } from "../../testing/fakeBackend";
import { NEXT_PAGE } from "../../testing/webViewMock";
import { withUniversity } from "../../testing/withUniversity";
import { withSafeArea } from "../../testing/withSafeArea";
import { COPIED_DURATION } from "./AddressPanel";
import { InAppBrowser } from "./InAppBrowser";
import { browserBack } from "./opening";
import { letSheetClose } from "../../testing/sheet";

const SITE = "https://site.example.org/start";

// The clipboard of the phone is not there in Jest: the copy is a mock that works.
jest.mock("../../lib/clipboard", () => ({ copyText: jest.fn(() => Promise.resolve(true)) }));

// The animations run in JavaScript, as on the web, so the fake timers move them.
jest.mock("../../ui/animation", () => ({
  ...jest.requireActual<object>("../../ui/animation"),
  useNativeDriver: false,
}));

describe("browserBack", () => {
  it.each([
    [true, "previous page"],
    [false, "close"],
  ])("with a previous page %s goes to %s", (canGoBack, expected) => {
    // act
    const back = browserBack(canGoBack);

    // assert
    expect(back).toBe(expected);
  });
});

describe("InAppBrowser", () => {
  async function renderBrowser(onClose: () => void = () => {}, appBar: ReactNode = null) {
    await render(
      withSafeArea(
        <InAppBrowser
          page={{
            url: SITE,
            info: { summary: <Text>Summary</Text>, details: null },
            serviceId: null,
          }}
          onClose={onClose}
          appBar={appBar}
        />,
      ),
    );
  }

  async function press(role: "button" | "link", name: string) {
    await fireEvent.press(screen.getByRole(role, { name }));
  }

  /** The back gesture of the phone, which reaches the `Modal` of the browser. */
  async function backGesture() {
    // The event rises from the bar to the `Modal` around it, as the gesture of a phone does.
    await fireEvent(screen.getByRole("button", { name: "Chiudi il browser" }), "requestClose");
  }

  it("opens with nowhere to go back or forward", async () => {
    // act
    await renderBrowser();

    // assert
    expect(screen.getByRole("button", { name: "Pagina precedente" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pagina successiva" })).toBeDisabled();
  });

  it("goes back and forward among the pages of the site, showing the host", async () => {
    // arrange
    await renderBrowser();
    await press("link", "Next page of the site");

    // act
    const hostAfterLink = screen.getByText("next.example.org");
    await press("button", "Pagina precedente");
    const pageAfterBack = screen.getByText(`web: ${SITE}`);
    await press("button", "Pagina successiva");

    // assert
    expect(hostAfterLink).toBeTruthy();
    expect(pageAfterBack).toBeTruthy();
    expect(screen.getByText(`web: ${NEXT_PAGE}`)).toBeTruthy();
  });

  it("goes to the previous page with the back gesture, and closes from the first one", async () => {
    // arrange
    const onClose = jest.fn();
    await renderBrowser(onClose);
    await press("link", "Next page of the site");

    // act
    await backGesture();
    const closedAfterOneBack = onClose.mock.calls.length;
    await backGesture();

    // assert
    expect(closedAfterOneBack).toBe(0);
    expect(screen.getByText(`web: ${SITE}`)).toBeTruthy();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows the bar of the app with its button, and hides it again", async () => {
    // arrange
    jest.useFakeTimers();
    await renderBrowser(() => {}, <Text>App bar</Text>);

    // act
    await press("button", "Mostra la barra dell'app");
    const shown = screen.queryByText("App bar") !== null;
    await press("button", "Nascondi la barra dell'app");
    // The bar sinks away before it leaves the page.
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    jest.useRealTimers();

    // assert
    expect(shown).toBe(true);
    expect(screen.queryByText("App bar")).toBeNull();
  });

  it("has no button for the bar when the app gives none", async () => {
    // act
    await renderBrowser();

    // assert
    expect(screen.queryByRole("button", { name: "Mostra la barra dell'app" })).toBeNull();
  });

  describe("the whole address", () => {
    const show = "Mostra l'indirizzo completo";

    it("opens under the bar when the host is pressed, and closes when pressed again", async () => {
      // arrange
      await renderBrowser();

      // act
      await press("button", show);
      const shownAddress = screen.queryByText(SITE) !== null;
      await press("button", "Nascondi l'indirizzo completo");

      // assert
      expect(shownAddress).toBe(true);
      expect(screen.queryByText(SITE)).toBeNull();
    });

    it("copies the address, and says so for a moment", async () => {
      // arrange
      jest.useFakeTimers();
      await renderBrowser();
      await press("button", show);

      // act
      await press("button", "Copia l'indirizzo");
      const saysCopied = screen.queryByRole("button", { name: "Copiato" }) !== null;
      await act(async () => {
        jest.advanceTimersByTime(COPIED_DURATION);
      });
      jest.useRealTimers();

      // assert
      expect(copyText).toHaveBeenCalledWith(SITE);
      expect(saysCopied).toBe(true);
      expect(screen.getByRole("button", { name: "Copia l'indirizzo" })).toBeTruthy();
    });

    it("the back gesture closes it before going back", async () => {
      // arrange
      const onClose = jest.fn();
      await renderBrowser(onClose);
      await press("button", show);

      // act
      await backGesture();

      // assert
      expect(screen.queryByText(SITE)).toBeNull();
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe("while the backend cannot be reached", () => {
    const unreachable = "Backend non raggiungibile";

    /** The university fails with a copy on the phone, so the message opens by itself. */
    async function renderOffline() {
      await render(
        withSafeArea(
          withUniversity(
            <InAppBrowser
              page={{ url: SITE, info: null, serviceId: null }}
              onClose={() => {}}
              appBar={null}
            />,
            { fetchFunction: failingNetwork() },
          ),
        ),
      );
      await screen.findByRole("heading", { name: unreachable });
    }

    it("shows the icon, which opens the message inside the browser", async () => {
      // arrange
      jest.useFakeTimers();
      await renderOffline();
      await press("button", "OK");
      await letSheetClose();

      // act
      await press("button", unreachable);

      // assert
      expect(screen.getByRole("heading", { name: unreachable })).toBeTruthy();
      jest.useRealTimers();
    });

    it("the back gesture closes the message before the page", async () => {
      // arrange
      jest.useFakeTimers();
      await renderOffline();

      // act: the bar is hidden behind the message, so it is found among the hidden elements.
      await fireEvent(
        screen.getByRole("button", { name: "Chiudi il browser", includeHiddenElements: true }),
        "requestClose",
      );
      await letSheetClose();

      // assert
      expect(screen.queryByRole("heading", { name: unreachable })).toBeNull();
      expect(screen.getByText(`web: ${SITE}`)).toBeTruthy();
      jest.useRealTimers();
    });
  });
});
