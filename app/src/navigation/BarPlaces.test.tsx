import { act, fireEvent, screen, userEvent, within } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import {
  PanResponder,
  Text,
  type GestureResponderEvent,
  type PanResponderCallbacks,
  type PanResponderGestureState,
} from "react-native";

import TabsLayout from "../../app/(tabs)/_layout";
import { OpenerProvider } from "../features/opening/OpenerContext";
import type { Service } from "../lib/api/catalogue";
import type { StoredCatalogue } from "../lib/storage/catalogueStorage";
import { answeringPaths } from "../testing/fakeBackend";
import { makeModuleService, makeService } from "../testing/sampleCatalogue";
import { sampleUniversity } from "../testing/sampleUniversity";
import { withCatalogue } from "../testing/withCatalogue";
import { BrowserAppBar } from "./BrowserAppBar";

const studyRoom = makeService({
  id: "study-room",
  name: { it: "Aule studio", en: "Study rooms" },
  url: "https://study.example.test",
});
const representatives = makeService({
  id: "representatives",
  name: { it: "Rappresentanti", en: "Representatives" },
  access: "verified",
});
const catalogue: Service[] = [
  makeModuleService("news"),
  makeModuleService("maps"),
  makeModuleService("channels"),
  studyRoom,
  representatives,
];

/** A page for each route, which says its name. */
function page(name: string) {
  function Page() {
    return <Text>{`page ${name}`}</Text>;
  }
  return Page;
}

async function renderBar(stored: Partial<StoredCatalogue> = {}) {
  const layout = () =>
    withCatalogue(
      <OpenerProvider
        appBar={(openTab, serviceId) => <BrowserAppBar openTab={openTab} serviceId={serviceId} />}
      >
        <TabsLayout />
      </OpenerProvider>,
      {
        copy: { ...sampleUniversity, backend: "http://index.test" },
        stored,
        fetchFunction: answeringPaths({ "/v1/departments/science/services": catalogue }),
      },
    );
  const names = ["index", "services", "news", "maps", "booklet", "channels", "profile", "info"];
  await renderRouter(
    {
      "(tabs)/_layout": layout,
      ...Object.fromEntries(names.map((name) => [`(tabs)/${name}`, page(name)])),
    },
    { initialUrl: "/" },
  );
  await act(async () => {});
}

/** The callbacks of the last swipe area made, to release a swipe of `dx` points on it. */
function spyOnSwipes(): (dx: number) => Promise<void> {
  const create = jest.spyOn(PanResponder, "create");
  return async (dx) => {
    const callbacks = create.mock.calls.at(-1)?.[0] as PanResponderCallbacks;
    const gesture = { dx, dy: 0 } as PanResponderGestureState;
    await act(async () => {
      callbacks.onMoveShouldSetPanResponder?.({} as GestureResponderEvent, gesture);
      callbacks.onPanResponderMove?.({} as GestureResponderEvent, gesture);
      callbacks.onPanResponderRelease?.({} as GestureResponderEvent, gesture);
    });
    await finishAnimations();
  };
}

/** Runs the slide of the places to its end: the page changes when the old one has slid out. */
async function finishAnimations() {
  await act(async () => {
    jest.advanceTimersByTime(2000);
  });
}

async function pressDot(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
  await finishAnimations();
}

function tabNames(): string[] {
  return screen.getAllByRole("tab").map((tab) => tab.props.accessibilityLabel as string);
}

describe("the places of the bottom bar", () => {
  // The time limit of the university's request, which never ends, must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it("shows Home, Services and the first page of the defaults, and Edit on the next page", async () => {
    // act
    await renderBar();

    // assert
    expect(tabNames()).toEqual(["Home", "Servizi", "News", "Mappe", "Libretto"]);
    expect(screen.getByRole("button", { name: "Pagina 1 di 2", selected: true })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Modifica" })).toBeNull();
  });

  it("changes page with a dot, and keeps Home and Services", async () => {
    // arrange
    await renderBar();

    // act
    await pressDot("Pagina 2 di 2");

    // assert
    expect(tabNames()).toEqual(["Home", "Servizi"]);
    expect(screen.getByRole("button", { name: "Modifica" })).toBeTruthy();
  });

  it.each([
    ["to the left shows the next page", [-60], true],
    ["to the right on the first page stays", [60], false],
    ["to the left and back to the right shows the first page", [-60, 60], false],
    ["that is short stays", [-20], false],
  ])("a swipe %s", async (_case, swipes, onSecond) => {
    // arrange
    const swipe = spyOnSwipes();
    await renderBar();

    // act
    for (const dx of swipes) {
      await swipe(dx);
    }

    // assert
    expect(screen.getByRole("button", { name: "Pagina 2 di 2", selected: onSecond })).toBeTruthy();
  });

  it("goes back to the first page with its dot", async () => {
    // arrange
    await renderBar();
    await pressDot("Pagina 2 di 2");

    // act
    await pressDot("Pagina 1 di 2");

    // assert
    expect(tabNames()).toEqual(["Home", "Servizi", "News", "Mappe", "Libretto"]);
  });

  it("stays on the page when the touch is taken by another view", async () => {
    // arrange
    const create = jest.spyOn(PanResponder, "create");
    await renderBar();
    const callbacks = create.mock.calls.at(-1)?.[0] as PanResponderCallbacks;

    // act
    await act(async () => {
      callbacks.onPanResponderTerminate?.(
        {} as GestureResponderEvent,
        { dx: -60, dy: 0 } as PanResponderGestureState,
      );
    });
    await finishAnimations();

    // assert
    expect(screen.getByRole("button", { name: "Pagina 1 di 2", selected: true })).toBeTruthy();
  });

  it("opens the page of a module place as a tab", async () => {
    // arrange
    await renderBar();

    // act
    await userEvent.press(screen.getByRole("tab", { name: "Mappe" }));

    // assert
    expect(await screen.findByText("page maps")).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Mappe", selected: true })).toBeTruthy();
  });

  it("draws the booklet in its coloured square, though the catalogue does not list it", async () => {
    // act
    await renderBar();

    // assert
    const booklet = screen.getByRole("tab", { name: "Libretto" });
    expect(
      within(booklet).getByTestId("service-icon", { includeHiddenElements: true }),
    ).toBeTruthy();
  });

  it("opens a favourite web app of the bar in the in-app browser", async () => {
    // arrange
    await renderBar({ favourites: ["study-room"], bar: ["service:study-room"] });

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Aule studio" }));

    // assert
    expect(screen.getByText("web: https://study.example.test")).toBeTruthy();
  });

  it("opens the access sheet for a favourite that needs a higher access", async () => {
    // arrange
    await renderBar({ favourites: ["representatives"], bar: ["service:representatives"] });

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Rappresentanti" }));

    // assert
    expect(screen.getByRole("heading", { name: "Accedi" })).toBeTruthy();
  });

  it("shows Edit on the first page of a short bar, and opens the bar panel", async () => {
    // arrange
    await renderBar({ bar: ["module:booklet"] });

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Modifica" }));

    // assert
    expect(screen.queryByRole("button", { name: /^Pagina/ })).toBeNull();
    expect(screen.getByRole("heading", { name: "Barra in basso" })).toBeTruthy();
  });

  it("goes back to a page that still exists when places are taken away", async () => {
    // arrange
    await renderBar();
    await pressDot("Pagina 2 di 2");
    await fireEvent.press(screen.getByRole("button", { name: "Modifica" }));

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: "Mappe" }));

    // assert
    expect(tabNames()).toEqual(["Home", "Servizi", "News", "Libretto"]);
    expect(screen.getByRole("button", { name: "Modifica" })).toBeTruthy();
  });

  it("brings the page of a module opened elsewhere into sight", async () => {
    // arrange
    await renderBar({
      favourites: ["study-room"],
      bar: ["module:news", "module:maps", "service:study-room", "module:channels"],
    });

    // act
    await act(async () => {
      router.navigate("/channels");
    });

    // assert
    expect(await screen.findByText("page channels")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pagina 2 di 2", selected: true })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Canali", selected: true })).toBeTruthy();
  });

  it("leaves the in-app browser for the page of a tab of its bar", async () => {
    // arrange
    await renderBar({ favourites: ["study-room"], bar: ["module:maps", "service:study-room"] });
    await fireEvent.press(screen.getByRole("button", { name: "Aule studio" }));
    await fireEvent.press(screen.getByRole("button", { name: "Mostra la barra dell'app" }));

    // act
    // The bar of the browser is drawn after the bar of the tabs.
    await fireEvent.press(screen.getAllByRole("tab", { name: "Mappe" }).at(-1)!);

    // assert
    expect(await screen.findByText("page maps")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Chiudi il browser" })).toBeNull();
  });

  it("shows the service the in-app browser is on, in the bar of the browser", async () => {
    // arrange
    await renderBar({ favourites: ["study-room"], bar: ["module:maps", "service:study-room"] });
    await fireEvent.press(screen.getByRole("button", { name: "Aule studio" }));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Mostra la barra dell'app" }));

    // assert
    const places = screen.getAllByRole("button", { name: "Aule studio" });
    expect(places.at(-1)).toBeSelected();
    expect(places[0]).not.toBeSelected();
  });
});
