import { fireEvent, render, screen } from "@testing-library/react-native";
import { Slot } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import { Linking, Platform, Pressable, Text } from "react-native";

import { withSafeArea } from "../../testing/withSafeArea";
import type { EntryInfo } from "./entryInfo";
import { OpenerProvider, useOpener } from "./OpenerContext";
import { openApp } from "./openApp";
import type { Opening } from "./opening";

// Starting another app is the work of `openApp`, which has its own tests.
jest.mock("./openApp", () => ({ openApp: jest.fn(() => Promise.resolve(true)) }));

// A sheet that tells when it is gone has a button that says so: the end of a `Modal` on iOS,
// which Jest never draws.
jest.mock("../../ui/Sheet", () => {
  const { createElement, Fragment } = jest.requireActual<typeof import("react")>("react");
  const { Pressable } = jest.requireActual<typeof import("react-native")>("react-native");
  const actual = jest.requireActual<typeof import("../../ui/Sheet")>("../../ui/Sheet");
  return {
    ...actual,
    Sheet: (props: Parameters<typeof actual.Sheet>[0]) =>
      createElement(
        Fragment,
        null,
        createElement(actual.Sheet, props),
        props.onDismiss === undefined
          ? null
          : createElement(Pressable, {
              role: "button",
              "aria-label": "The sheet is gone",
              onPress: props.onDismiss,
            }),
      ),
  };
});

// The in-app browser says when it is gone in the same way.
jest.mock("./InAppBrowser", () => {
  const { createElement, Fragment } = jest.requireActual<typeof import("react")>("react");
  const { Pressable } = jest.requireActual<typeof import("react-native")>("react-native");
  const actual = jest.requireActual<typeof import("./InAppBrowser")>("./InAppBrowser");
  return {
    ...actual,
    InAppBrowser: (props: Parameters<typeof actual.InAppBrowser>[0]) =>
      createElement(
        Fragment,
        null,
        createElement(actual.InAppBrowser, props),
        createElement(Pressable, {
          role: "button",
          "aria-label": "The browser is gone",
          onPress: props.onDismiss,
        }),
      ),
  };
});

const SITE = "https://site.example.test/page";
const APP = { android: "org.example.campus", ios: "123" };
const info: EntryInfo = {
  summary: <Text>About the site</Text>,
  details: <Text>Every detail</Text>,
};

/** One button for each opening. */
function Probe() {
  const { open } = useOpener();
  const openings: Record<string, [Opening | null, EntryInfo?]> = {
    module: [{ kind: "module", href: "/news" }],
    browser: [{ kind: "browser", url: SITE }, info],
    "browser without info": [{ kind: "browser", url: SITE }],
    telegram: [{ kind: "confirm", target: "telegram", url: "https://t.me/example" }, info],
    outside: [{ kind: "confirm", target: "outside", url: SITE }],
    app: [{ kind: "confirm", target: "app", url: SITE, app: APP }],
    nothing: [null],
  };
  return (
    <>
      {Object.entries(openings).map(([name, [opening, entryInfo]]) => (
        <Pressable
          key={name}
          role="button"
          aria-label={name}
          onPress={() => open(opening, entryInfo)}
        />
      ))}
    </>
  );
}

async function renderProbe() {
  await render(
    withSafeArea(
      <OpenerProvider>
        <Probe />
      </OpenerProvider>,
    ),
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

describe("OpenerProvider", () => {
  // The preset of jest-expo makes `Linking.openURL` a mock already, which keeps its calls.
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("opens a module as a page of the app", async () => {
    // arrange
    await renderRouter({
      _layout: () => (
        <OpenerProvider>
          <Slot />
        </OpenerProvider>
      ),
      index: Probe,
      news: () => <Text>News page</Text>,
    });

    // act
    await press("module");

    // assert
    expect(await screen.findByText("News page")).toBeTruthy();
  });

  it("opens a web address in the in-app browser, with its host", async () => {
    // arrange
    await renderProbe();

    // act
    await press("browser");

    // assert
    expect(screen.getByText(`web: ${SITE}`)).toBeTruthy();
    expect(screen.getByText("site.example.test")).toBeTruthy();
  });

  it("closes the in-app browser", async () => {
    // arrange
    await renderProbe();
    await press("browser");

    // act
    await press("Chiudi il browser");

    // assert
    expect(screen.queryByText(`web: ${SITE}`)).toBeNull();
  });

  it("opens the real site outside the app from the in-app browser", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderProbe();
    await press("browser");

    // act
    await fireEvent.press(screen.getByRole("link", { name: "Apri il sito vero" }));

    // assert
    expect(openUrl).toHaveBeenCalledWith(SITE);
  });

  it("opens the info sheet over the in-app browser", async () => {
    // arrange
    await renderProbe();
    await press("browser");

    // act
    await press("Informazioni");

    // assert
    expect(screen.getByText("About the site")).toBeTruthy();
  });

  it("has no info button in the in-app browser without info", async () => {
    // arrange
    await renderProbe();

    // act
    await press("browser without info");

    // assert
    expect(screen.getByText(`web: ${SITE}`)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Informazioni" })).toBeNull();
  });

  it.each([
    ["telegram", "Stai per aprire Telegram", "Apri in Telegram", "https://t.me/example"],
    ["outside", "Stai per uscire dall'hub", "Apri l'app", SITE],
  ])("asks before opening %s, then opens it", async (name, title, button, url) => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderProbe();
    await press(name);
    const asked = screen.queryByRole("heading", { name: title }) !== null;

    // act
    await press(button);

    // assert
    expect(asked).toBe(true);
    expect(openUrl).toHaveBeenCalledWith(url);
    expect(screen.queryByRole("heading", { name: title })).toBeNull();
  });

  it("opens the app of a service in place of its site", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderProbe();
    await press("app");

    // act
    await press("Apri l'app");

    // assert
    expect(openApp).toHaveBeenCalledWith(APP, SITE);
    expect(openUrl).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Questo servizio ha la sua app" })).toBeNull();
  });

  it("does not fail when the phone opens nothing", async () => {
    // arrange
    jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("No Activity found"));
    await renderProbe();
    await press("outside");

    // act
    await press("Apri l'app");

    // assert
    expect(screen.queryByRole("heading", { name: "Stai per uscire dall'hub" })).toBeNull();
  });

  it("shows what is about to open in the confirmation", async () => {
    // act
    await renderProbe();
    await press("telegram");

    // assert
    expect(screen.getByText("About the site")).toBeTruthy();
  });

  it("opens nothing when the confirmation is cancelled", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderProbe();
    await press("outside");

    // act
    await press("Annulla");

    // assert
    expect(openUrl).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Stai per uscire dall'hub" })).toBeNull();
  });

  it("opens nothing for an entry that opens nothing", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderProbe();

    // act
    await press("nothing");

    // assert
    expect(openUrl).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Chiudi il browser" })).toBeNull();
  });

  it.each([
    ["Android", "android", true],
    ["iOS, once the confirmation is gone", "ios", true],
    ["iOS, while the confirmation is still going", "ios", false],
  ] as const)(
    "opens the site of an app in the in-app browser on %s",
    async (_case, os, dismissed) => {
      // arrange
      jest.replaceProperty(Platform, "OS", os);
      const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
      await renderProbe();
      await press("telegram");
      // act
      await press("Apri il sito qui nell'hub");
      if (dismissed) {
        await press("The sheet is gone");
      }

      // assert
      expect(openUrl).not.toHaveBeenCalled();
      const browserOpen = screen.queryByText("web: https://t.me/example") !== null;
      expect(browserOpen).toBe(os === "android" || dismissed);
    },
  );

  it.each([
    ["Android, over the browser", "android", false, true, true],
    ["iOS, once the browser is gone", "ios", true, true, false],
    ["iOS, while the browser is still going", "ios", false, false, false],
  ] as const)(
    "asks before leaving from inside the in-app browser on %s",
    async (_case, os, dismissed, asked, browserOpen) => {
      // arrange
      jest.replaceProperty(Platform, "OS", os);
      await renderProbe();
      await press("browser");

      // act
      await press("telegram");
      if (dismissed) {
        await press("The browser is gone");
      }

      // assert
      const confirmation = screen.queryByRole("button", { name: "Apri il sito qui nell'hub" });
      expect(confirmation !== null).toBe(asked);
      const closeBrowser = screen.queryByRole("button", { name: "Chiudi il browser" });
      expect(closeBrowser !== null).toBe(browserOpen);
    },
  );

  it("asks nothing when the in-app browser is closed on iOS", async () => {
    // arrange
    jest.replaceProperty(Platform, "OS", "ios");
    await renderProbe();
    await press("browser");

    // act
    await press("Chiudi il browser");
    await press("The browser is gone");

    // assert
    expect(screen.queryByRole("button", { name: "Apri il sito qui nell'hub" })).toBeNull();
  });

  it("offers no in-app site on the web, which has no in-app browser", async () => {
    // arrange
    jest.replaceProperty(Platform, "OS", "web");
    await renderProbe();

    // act
    await press("telegram");

    // assert
    expect(screen.queryByRole("button", { name: "Apri il sito qui nell'hub" })).toBeNull();
  });
});
