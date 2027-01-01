import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";

import type { Service } from "../../lib/api/catalogue";
import { REQUEST_TIMEOUT_MS } from "../../lib/api/dataSource";
import type { University } from "../../lib/api/universities";
import { SERVICE_VIEW_KEY } from "../../lib/storage/catalogueStorage";
import { savedDataKey } from "../../lib/storage/savedDataStorage";
import { answeringPaths, failingNetwork, neverAnswering } from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { makeModuleService, makeService } from "../../testing/sampleCatalogue";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { withCatalogue } from "../../testing/withCatalogue";
import { withSafeArea } from "../../testing/withSafeArea";
import { OpenerProvider } from "../opening/OpenerContext";
import { ServicesScreen } from "./ServicesScreen";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };
const studyRoom = makeService({ id: "study-room", category: "study" });
const bot = makeService({
  id: "bot",
  name: { it: "Bot", en: "Bot" },
  category: "information",
  kind: "telegram",
  url: "https://t.me/example_bot",
});
const representatives = makeService({
  id: "representatives",
  name: { it: "Rappresentanti", en: "Representatives" },
  category: "representation",
  access: "verified",
});
const news = makeModuleService("news", { name: { it: "Notizie", en: "News" } });
const catalogue: Service[] = [studyRoom, bot, representatives, news];

type Options = Parameters<typeof withCatalogue>[1];

async function renderServices(options: Options = {}) {
  await render(
    withSafeArea(
      withCatalogue(
        <OpenerProvider>
          <ServicesScreen />
        </OpenerProvider>,
        {
          copy: withBackend,
          fetchFunction: answeringPaths({ "/v1/departments/science/services": catalogue }),
          ...options,
        },
      ),
    ),
  );
  await screen.findByText(/^\d+ servizi/);
}

async function press(role: "button" | "radio" | "checkbox", name: string | RegExp) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

describe("ServicesScreen", () => {
  // The time limit of the university's request, which never ends, must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows the contacts card, then every service with its author and kind", async () => {
    // act
    await renderServices();

    // assert
    expect(screen.getByRole("link", { name: /^Contatti e segreteria/ })).toBeTruthy();
    expect(screen.getByText("4 servizi")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bot, Telegram" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Notizie, App nativa" })).toBeTruthy();
  });

  it.each([
    ["two categories", ["Informazioni", "Rappresentanza"], "Categoria: 6", "1 servizio"],
    [
      "every category",
      [
        "Studio",
        "Informazioni",
        "Mensa",
        "Comunità",
        "Lavoro",
        "Sport",
        "Rappresentanza",
        "Trasporti",
      ],
      "Categoria: 0",
      "0 servizi",
    ],
  ])("leaves out %s unchecked in the category sheet", async (_case, unchecked, button, count) => {
    // arrange
    await renderServices();
    await press("button", "Categoria");

    // act
    for (const category of unchecked) {
      await press("checkbox", category);
    }
    await press("button", "Fatto");

    // assert
    expect(screen.getByText(count)).toBeTruthy();
    expect(screen.getByRole("button", { name: button })).toBeTruthy();
  });

  it.each([
    ["clears every category", [], "Deseleziona tutte", "Categoria: 0"],
    ["chooses every category again", ["Studio"], "Seleziona tutte", "Categoria"],
  ])("%s with the button of the sheet", async (_case, unchecked, sheetButton, button) => {
    // arrange
    await renderServices();
    await press("button", "Categoria");
    for (const category of unchecked) {
      await press("checkbox", category);
    }

    // act
    await press("button", sheetButton);
    await press("button", "Fatto");

    // assert
    expect(screen.getByRole("button", { name: button })).toBeTruthy();
  });

  it("lists only the official services with their toggle, marked as such", async () => {
    // arrange
    const official = makeService({
      id: "smartedu",
      name: { it: "SmartEdu", en: "SmartEdu" },
      official: true,
    });
    await renderServices({
      fetchFunction: answeringPaths({
        "/v1/departments/science/services": [official, makeService()],
      }),
    });

    // act
    await press("button", "Solo i servizi ufficiali");

    // assert
    expect(screen.getByRole("button", { name: "SmartEdu, Web app, ufficiale" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aule studio, Web app" })).toBeNull();
  });

  it("shows only the services of the categories still checked", async () => {
    // arrange
    await renderServices();
    await press("button", "Categoria");

    // act
    await press("checkbox", "Informazioni");
    await press("checkbox", "Rappresentanza");

    // assert
    expect(screen.getByRole("button", { name: "Aule studio, Web app" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Bot, Telegram" })).toBeNull();
  });

  it.each([
    ["bot", "1 servizio"],
    ["autore di prova", "3 servizi"],
    ["mensa", "0 servizi"],
  ])("finds the services that hold %p", async (query, count) => {
    // arrange
    await renderServices();

    // act
    await fireEvent.changeText(screen.getByRole("searchbox", { name: "Cerca un servizio" }), query);

    // assert
    expect(screen.getByText(count)).toBeTruthy();
  });

  it("says so when no service is found", async () => {
    // arrange
    await renderServices();

    // act
    await fireEvent.changeText(screen.getByRole("searchbox"), "mensa");

    // assert
    expect(screen.getByText("Nessun servizio trovato.")).toBeTruthy();
  });

  it("keeps the stars and the Favourites filter when the view changes, and stores the view", async () => {
    // arrange
    const store = fakeStore();
    await renderServices({ store });
    await press("checkbox", "Aggiungi ai preferiti: Bot");
    await press("button", "Solo i preferiti");

    // act
    await press("radio", "Griglia");

    // assert
    expect(screen.getByText("1 servizio")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Solo i preferiti", selected: true })).toBeTruthy();
    expect(
      screen.getByRole("checkbox", { name: "Togli dai preferiti: Bot", checked: true }),
    ).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Griglia", checked: true })).toBeTruthy();
    expect(JSON.parse(store.saved.get(SERVICE_VIEW_KEY) ?? "null")).toBe("grid");
  });

  it("opens the bar panel", async () => {
    // arrange
    await renderServices();

    // act
    await press("button", "Modifica la barra");

    // assert
    expect(screen.getByRole("heading", { name: "Barra in basso" })).toBeTruthy();
  });

  it("starts in the stored view", async () => {
    // act
    await renderServices({ stored: { view: "grid" } });

    // assert
    expect(screen.getByRole("radio", { name: "Griglia", checked: true })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Elenco", checked: false })).toBeTruthy();
    // The only tabs of a page are those of the bar.
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
  });

  it("opens the access sheet for a service that needs a higher access", async () => {
    // arrange
    await renderServices();

    // act
    await press("button", /^Rappresentanti, Web app, Serve un accesso più alto/);

    // assert
    expect(screen.getByRole("heading", { name: "Accedi" })).toBeTruthy();
  });

  it("opens a service that the access level allows", async () => {
    // arrange
    await renderServices({ settings: { accessLevel: "verified" } });

    // act
    await press("button", "Rappresentanti, Web app");

    // assert
    expect(screen.queryByRole("heading", { name: "Accedi" })).toBeNull();
    expect(screen.getByRole("button", { name: "Chiudi il browser" })).toBeTruthy();
  });

  it("asks before opening a Telegram service, with what it is", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderServices();
    await press("button", "Bot, Telegram");

    // act
    await press("button", "Apri in Telegram");

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://t.me/example_bot");
  });

  it('opens the info sheet of a service with its "i"', async () => {
    // arrange
    await renderServices();

    // act
    await press("button", "Informazioni: Bot");
    await press("button", "Mostra di più");

    // assert
    expect(screen.getByRole("heading", { name: "Bot" })).toBeTruthy();
    expect(screen.getAllByText("Si apre in Telegram")).toHaveLength(2);
    expect(screen.getByRole("checkbox", { name: "Aggiungi ai preferiti" })).toBeTruthy();
  });

  it("closes the info sheet", async () => {
    // arrange
    await renderServices();
    await press("button", "Informazioni: Bot");

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Chiudi le informazioni" }));

    // assert
    // The sheet rolls up before it leaves the page.
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Bot" })).toBeNull());
  });

  it("shows the sample catalogue with the demo label for a university without a backend", async () => {
    // act
    await renderServices({ copy: sampleUniversity });

    // assert
    expect(screen.getByText("demo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bot delle domande, Telegram" })).toBeTruthy();
  });

  it("shows the error, and the services after a retry", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await render(
      withSafeArea(withCatalogue(<ServicesScreen />, { copy: withBackend, fetchFunction })),
    );
    await screen.findByRole("alert");
    fetchFunction.mockImplementation(answeringPaths({ "/v1/departments/science/services": [bot] }));

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Riprova" }));

    // assert
    expect(await screen.findByText("1 servizio")).toBeTruthy();
  });

  it("shows the copy on the device, marked as saved, when the backend fails", async () => {
    // arrange
    const store = fakeStore({
      [savedDataKey("services", withBackend.id, "science")]: JSON.stringify({
        savedAt: "2026-12-29T08:00:00.000Z",
        data: [studyRoom],
      }),
    });

    // act
    await renderServices({ store, fetchFunction: failingNetwork() });

    // assert
    expect(screen.getByRole("button", { name: "Backend non raggiungibile" })).toBeTruthy();
    expect(screen.getByText("1 servizio")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the copy on the device at once while the backend is asked, and marks it once the backend gives up", async () => {
    // arrange
    const store = fakeStore({
      [savedDataKey("services", withBackend.id, "science")]: JSON.stringify({
        savedAt: "2026-12-29T08:00:00.000Z",
        data: [studyRoom],
      }),
    });
    await renderServices({ store, fetchFunction: neverAnswering() });
    expect(await screen.findByText("1 servizio")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Backend non raggiungibile" })).toBeNull();

    // act
    await act(async () => {
      jest.advanceTimersByTime(REQUEST_TIMEOUT_MS);
    });

    // assert
    expect(await screen.findByRole("button", { name: "Backend non raggiungibile" })).toBeTruthy();
    expect(screen.getByText("1 servizio")).toBeTruthy();
  });

  it("keeps the services it receives on the device", async () => {
    // arrange
    const store = fakeStore();

    // act
    await renderServices({ store });

    // assert
    const kept = store.saved.get(savedDataKey("services", withBackend.id, "science"));
    expect(JSON.parse(kept ?? "null").data).toHaveLength(catalogue.length);
  });
});
