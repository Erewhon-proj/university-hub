import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Linking } from "react-native";

import type { Channel, Service } from "../../lib/api/catalogue";
import { FAVOURITE_CHANNELS_KEY } from "../../lib/storage/catalogueStorage";
import { savedDataKey } from "../../lib/storage/savedDataStorage";
import type { University } from "../../lib/api/universities";
import { answeringPaths, failingNetwork, type FakeFetch } from "../../testing/fakeBackend";
import { makeChannel, makeModuleService } from "../../testing/sampleCatalogue";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { withCatalogue } from "../../testing/withCatalogue";
import { withSafeArea } from "../../testing/withSafeArea";
import { OpenerProvider } from "../opening/OpenerContext";
import { ChannelsScreen } from "./ChannelsScreen";

const withBackend: University = { ...sampleUniversity, backend: "http://index.test" };
const site = makeChannel({
  id: "site",
  name: { it: "Sito dell'ateneo", en: "University website" },
  category: "university",
  url: "https://university.example.test",
});
const notices = makeChannel({
  id: "notices",
  name: { it: "Avvisi", en: "Notices" },
  platform: "telegram",
  category: "department",
  official: false,
  maintainer: "Studenti",
  url: "https://t.me/example_notices",
});
const channelsService = makeModuleService("channels", {
  name: { it: "Canali e link", en: "Channels and links" },
  description: { it: "Tutti i link.", en: "Every link." },
});

function backend(channels: Channel[], services: Service[] = [channelsService]): FakeFetch {
  return answeringPaths({
    "/v1/departments/science/channels": channels,
    "/v1/departments/science/services": services,
  });
}

async function renderChannels(
  fetchFunction: FakeFetch,
  copy: University = withBackend,
  store: FakeStore = fakeStore(),
) {
  await render(
    withSafeArea(
      withCatalogue(
        <OpenerProvider>
          <ChannelsScreen />
        </OpenerProvider>,
        { copy, fetchFunction, store },
      ),
    ),
  );
}

async function press(role: "button" | "tab" | "checkbox", name: string | RegExp) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

describe("ChannelsScreen", () => {
  // The time limit of the university's request, which never ends, must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows every link with its platform, who runs it and the official mark", async () => {
    // act
    await renderChannels(backend([site, notices]));

    // assert
    expect(await screen.findByRole("button", { name: "Avvisi, Telegram" })).toBeTruthy();
    expect(screen.getByText("Sito web · Gestito da Ateneo di prova")).toBeTruthy();
    expect(screen.getByText("Telegram · Gestito da Studenti")).toBeTruthy();
    expect(screen.getAllByText("Ufficiale")).toHaveLength(1);
  });

  it.each([
    ["Ateneo", "Avvisi, Telegram", "Sito dell'ateneo, Sito web"],
    ["Dipartimento", "Sito dell'ateneo, Sito web", "Avvisi, Telegram"],
  ])("leaves out the links of %s unchecked", async (category, shown, hidden) => {
    // arrange
    await renderChannels(backend([site, notices]));
    await screen.findByRole("button", { name: shown });
    await press("button", "Categoria");

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: category }));
    await press("button", "Fatto");

    // assert
    expect(screen.getByRole("button", { name: shown })).toBeTruthy();
    expect(screen.queryByRole("button", { name: hidden })).toBeNull();
    expect(screen.getByRole("button", { name: "Categoria: 3" })).toBeTruthy();
  });

  it("says so when no link is left", async () => {
    // arrange
    await renderChannels(backend([site]));
    await screen.findByRole("button", { name: "Sito dell'ateneo, Sito web" });
    await press("button", "Categoria");

    // act
    await fireEvent.press(screen.getByRole("checkbox", { name: "Ateneo" }));

    // assert
    expect(screen.getByText("Nessun link trovato.")).toBeTruthy();
  });

  it("stars a link and stores it", async () => {
    // arrange
    const store = fakeStore();
    await renderChannels(backend([site, notices]), withBackend, store);
    await screen.findByRole("button", { name: "Avvisi, Telegram" });

    // act
    await press("checkbox", "Aggiungi ai preferiti: Avvisi");

    // assert
    expect(screen.getByRole("checkbox", { name: "Togli dai preferiti: Avvisi" })).toBeChecked();
    expect(JSON.parse(store.saved.get(FAVOURITE_CHANNELS_KEY) ?? "null")).toEqual(["notices"]);
  });

  it.each([
    ["only the favourites", "Solo i preferiti", "Avvisi, Telegram", "Sito dell'ateneo, Sito web"],
    [
      "only the official links",
      "Solo i link ufficiali",
      "Sito dell'ateneo, Sito web",
      "Avvisi, Telegram",
    ],
  ])("lists %s with its toggle", async (_case, toggle, shown, hidden) => {
    // arrange
    await renderChannels(backend([site, notices]));
    await screen.findByRole("button", { name: shown });
    await press("checkbox", "Aggiungi ai preferiti: Avvisi");

    // act
    await press("button", toggle);

    // assert
    expect(screen.getByRole("button", { name: shown })).toBeTruthy();
    expect(screen.queryByRole("button", { name: hidden })).toBeNull();
  });

  it("lists only the links that hold the searched text", async () => {
    // arrange
    await renderChannels(backend([site, notices]));
    await screen.findByRole("button", { name: "Avvisi, Telegram" });

    // act
    await fireEvent.changeText(
      screen.getByRole("searchbox", { name: "Cerca un canale o un link" }),
      "avvisi",
    );

    // assert
    expect(screen.getByRole("button", { name: "Avvisi, Telegram" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Sito dell'ateneo, Sito web" })).toBeNull();
  });

  it("clears every category and chooses them all again from the sheet", async () => {
    // arrange
    await renderChannels(backend([site]));
    await screen.findByRole("button", { name: "Sito dell'ateneo, Sito web" });
    await press("button", "Categoria");

    // act
    await press("button", "Deseleziona tutte");
    const leftAfterClearing = screen.queryByRole("button", { name: "Sito dell'ateneo, Sito web" });
    await press("button", "Seleziona tutte");

    // assert
    expect(leftAfterClearing).toBeNull();
    expect(screen.getByRole("button", { name: "Sito dell'ateneo, Sito web" })).toBeTruthy();
  });

  it("opens a website in the in-app browser", async () => {
    // arrange
    await renderChannels(backend([site]));

    // act
    await fireEvent.press(
      await screen.findByRole("button", { name: "Sito dell'ateneo, Sito web" }),
    );

    // assert
    expect(screen.getByText("web: https://university.example.test")).toBeTruthy();
  });

  it("asks before opening Telegram", async () => {
    // arrange
    const openUrl = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await renderChannels(backend([notices]));
    await fireEvent.press(await screen.findByRole("button", { name: "Avvisi, Telegram" }));

    // act
    await press("button", "Apri in Telegram");

    // assert
    expect(openUrl).toHaveBeenCalledWith("https://t.me/example_notices");
  });

  it("opens the info sheet of a link", async () => {
    // arrange
    await renderChannels(backend([notices]));
    await screen.findByRole("button", { name: "Avvisi, Telegram" });

    // act
    await press("button", "Informazioni: Avvisi");

    // assert
    expect(screen.getByRole("heading", { name: "Avvisi" })).toBeTruthy();
    expect(screen.getByText("Si apre in Telegram")).toBeTruthy();
  });

  it("closes the info sheet of a link", async () => {
    // arrange
    await renderChannels(backend([notices]));
    await screen.findByRole("button", { name: "Avvisi, Telegram" });
    await press("button", "Informazioni: Avvisi");

    // act
    await press("button", "Chiudi le informazioni");

    // assert
    // The sheet rolls up before it leaves the page.
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Avvisi" })).toBeNull());
  });

  it("opens the info sheet of the module from the title row", async () => {
    // arrange
    await renderChannels(backend([site]));
    await screen.findByRole("button", { name: "Sito dell'ateneo, Sito web" });

    // act
    await press("button", "Informazioni");

    // assert
    expect(screen.getByText("Tutti i link.")).toBeTruthy();
  });

  it("has no info button in the title row when the catalogue does not list the module", async () => {
    // act
    await renderChannels(backend([site], []));
    await screen.findByRole("button", { name: "Sito dell'ateneo, Sito web" });

    // assert
    expect(screen.queryByRole("button", { name: "Informazioni" })).toBeNull();
  });

  it("shows the sample links with the demo label for a university without a backend", async () => {
    // act
    await renderChannels(failingNetwork(), sampleUniversity);

    // assert
    expect(await screen.findByText("demo")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Sito dell'ateneo, Sito web" })).toBeTruthy();
  });

  it("shows the error, and the links after a retry", async () => {
    // arrange
    const fetchFunction = failingNetwork();
    await renderChannels(fetchFunction);
    await screen.findByRole("alert");
    fetchFunction.mockImplementation(backend([site]));

    // act
    await press("button", "Riprova");

    // assert
    expect(await screen.findByRole("button", { name: "Sito dell'ateneo, Sito web" })).toBeTruthy();
  });

  it("shows the saved copy, with the icon of the unreachable backend, when the backend fails", async () => {
    // arrange
    const store = fakeStore({
      [savedDataKey("channels", withBackend.id, "science")]: JSON.stringify({
        savedAt: "2026-12-29T08:00:00.000Z",
        data: [notices],
      }),
    });

    // act
    await renderChannels(failingNetwork(), withBackend, store);

    // assert
    expect(await screen.findByRole("button", { name: "Backend non raggiungibile" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Avvisi/ })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
