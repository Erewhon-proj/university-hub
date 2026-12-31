import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import * as ReactNative from "react-native";

import type { NewsFeed } from "../../lib/api/news";
import { SAVED_NEWS_KEY } from "../../lib/storage/newsStorage";
import { answeringPaths, failingNetwork, type FakeFetch } from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { newsItem } from "../../testing/newsItem";
import { withSafeArea } from "../../testing/withSafeArea";
import { universityWithBackend, withNews } from "../../testing/withNews";
import { notte } from "../../theme/themes";
import { localDayOf, shortDay, timeOfDay } from "./dates";
import { NewsScreen } from "./NewsScreen";

jest.mock("expo-router", () => ({
  ...jest.requireActual<object>("expo-router"),
  router: { push: jest.fn() },
}));

const exam = newsItem({
  url: "https://science.example.test/news/exam",
  title: "Appello di febbraio",
  type: "exams",
  paragraphs: ["Le prenotazioni aprono il 15 gennaio."],
});
const lesson = newsItem({
  url: "https://science.example.test/news/lesson",
  title: "Lezioni sospese",
});
const COLLECTED = "2026-12-30T08:05:00Z";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const feed: NewsFeed = { news: [exam, lesson], collectedAt: COLLECTED };

const backend = (body: NewsFeed = feed) => answeringPaths({ "/v1/departments/science/news": body });

async function openNews(newsFetch: FakeFetch = backend(), store: FakeStore = fakeStore()) {
  await render(
    withSafeArea(withNews(<NewsScreen />, { university: universityWithBackend, newsFetch, store })),
  );
}

async function press(name: string | RegExp) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

describe("NewsScreen", () => {
  // The time limit of a request must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("lists the news of the backend with what, where and when, and the time they were read", async () => {
    // arrange
    jest.setSystemTime(new Date(Date.parse(COLLECTED) + HOUR));

    // act
    await openNews();

    // assert
    expect(await screen.findByRole("button", { name: /^Appello di febbraio,/ })).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Appello di febbraio, Esami, DS, giovedì 10 dicembre 2026",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Esami")).toBeTruthy();
    // The badge of the day is drawn for the eye, and the label of the row says it.
    expect(screen.getAllByText("10", { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getAllByText("dic", { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.getByText("Le prenotazioni aprono il 15 gennaio.")).toBeTruthy();
    expect(
      screen.getByText(`2 notizie · aggiornate alle ${timeOfDay(COLLECTED, "it")}`),
    ).toBeTruthy();
    expect(screen.queryByText("demo")).toBeNull();
  });

  it("names the day the news were read when it is not today", async () => {
    // arrange
    jest.setSystemTime(new Date(Date.parse(COLLECTED) + 2 * DAY));

    // act
    await openNews();

    // assert
    const day = shortDay(localDayOf(COLLECTED), "it");
    expect(
      await screen.findByText(
        `2 notizie · aggiornate il ${day} alle ${timeOfDay(COLLECTED, "it")}`,
      ),
    ).toBeTruthy();
  });

  it("shows sample news marked demo for a university without a backend", async () => {
    // act
    await render(withSafeArea(withNews(<NewsScreen />)));

    // assert
    expect(await screen.findByText("demo")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Salva" }).length).toBeGreaterThan(0);
  });

  it("says the backend is still collecting when it has never read the sources", async () => {
    // act
    await openNews(backend({ news: [], collectedAt: null }));

    // assert
    expect(
      await screen.findByText("Il server sta raccogliendo le notizie: riprova tra qualche minuto."),
    ).toBeTruthy();
  });

  it("loads the news again with the refresh button", async () => {
    // arrange
    const newsFetch = backend();
    await openNews(newsFetch);
    await screen.findByRole("button", { name: /^Appello di febbraio,/ });

    // act
    await press("Aggiorna");

    // assert
    expect(await screen.findByRole("button", { name: /^Appello di febbraio,/ })).toBeTruthy();
    expect(newsFetch).toHaveBeenCalledTimes(2);
  });

  it("shows the error box when the backend fails, and tries again", async () => {
    // arrange
    const newsFetch = failingNetwork();
    await openNews(newsFetch);
    await screen.findByRole("alert");

    // act
    await press("Riprova");

    // assert
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(newsFetch).toHaveBeenCalledTimes(2);
  });

  it("narrows the list to the search", async () => {
    // arrange
    await openNews();
    await screen.findByRole("button", { name: /^Appello di febbraio,/ });

    // act
    await fireEvent.changeText(screen.getByRole("searchbox"), "prenotazioni");

    // assert
    expect(screen.getByRole("button", { name: /^Appello di febbraio,/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Lezioni sospese,/ })).toBeNull();
  });

  it("clears the search and the filters when nothing matches", async () => {
    // arrange
    await openNews();
    await screen.findByRole("button", { name: /^Appello di febbraio,/ });
    await press("Tipologia");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Esami" }));
    await press("Fatto");
    await fireEvent.changeText(screen.getByRole("searchbox"), "prenotazioni");
    expect(screen.getByText("Nessuna notizia corrisponde alla ricerca o ai filtri.")).toBeTruthy();

    // act
    await press("Azzera ricerca e filtri");

    // assert
    expect(screen.getByRole("button", { name: /^Appello di febbraio,/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Lezioni sospese,/ })).toBeTruthy();
    expect(screen.getByRole("searchbox").props.value).toBe("");
  });

  it("saves a news item with its star and lists it under Salvate", async () => {
    // arrange
    const store = fakeStore();
    await openNews(backend(), store);
    await screen.findByRole("button", { name: /^Appello di febbraio,/ });

    // act
    await fireEvent.press(screen.getAllByRole("button", { name: "Salva" })[0]);
    await press("Salvate");

    // assert
    expect(screen.getByRole("button", { name: "Togli dalle salvate" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Lezioni sospese,/ })).toBeNull();
    expect(JSON.parse(store.saved.get(SAVED_NEWS_KEY) ?? "[]")).toEqual([exam]);
  });

  it("lists the saved news while the backend fails, also those it no longer has", async () => {
    // arrange
    const gone = newsItem({ url: "https://science.example.test/news/gone", title: "Bando chiuso" });
    await openNews(failingNetwork(), fakeStore({ [SAVED_NEWS_KEY]: JSON.stringify([gone]) }));
    await screen.findByRole("alert");

    // act
    await press("Salvate");

    // assert
    expect(screen.getByRole("button", { name: /^Bando chiuso,/ })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says that nothing is saved yet", async () => {
    // arrange
    await openNews();

    // act
    await press("Salvate");

    // assert
    expect(screen.getByText("Non hai ancora salvato notizie.")).toBeTruthy();
  });

  it("opens the detail of a news item", async () => {
    // arrange
    await openNews();

    // act
    await fireEvent.press(await screen.findByRole("button", { name: /^Appello di febbraio,/ }));

    // assert
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/news-item",
      params: { url: exam.url },
    });
  });

  it("uses the dark theme when the device is dark", async () => {
    // arrange
    jest.spyOn(ReactNative, "useColorScheme").mockReturnValue("dark");
    await openNews();

    // act
    const header = screen.getByRole("header", { name: "News" });

    // assert
    expect(header).toHaveStyle({ color: notte.colors.ink });
  });

  it("names another department that could not be loaded, keeps the news, and tries again", async () => {
    // arrange
    const newsFetch = backend();
    await openNews(newsFetch);
    await screen.findByRole("button", { name: /^Appello di febbraio,/ });
    await press("Sorgente: 3");
    await press("Mostra le sorgenti di Dipartimento di Lettere");
    await fireEvent.press(screen.getByRole("checkbox", { name: "Dipartimento di Lettere" }));
    await press("Fatto");
    expect(await screen.findByText("Non caricate: DL")).toBeTruthy();

    // act
    await press("Riprova");

    // assert
    expect(await screen.findByText("Non caricate: DL")).toBeTruthy();
    expect(screen.getByRole("button", { name: /^Appello di febbraio,/ })).toBeTruthy();
    expect(newsFetch).toHaveBeenCalledTimes(4);
  });
});
