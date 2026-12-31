import { fireEvent, render, screen } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BackHandler, Linking } from "react-native";

import type { NewsItem } from "../../lib/api/news";
import { SAVED_NEWS_KEY } from "../../lib/storage/newsStorage";
import { fakeStore } from "../../testing/fakeStore";
import { newsItem } from "../../testing/newsItem";
import { withSafeArea } from "../../testing/withSafeArea";
import { withNews } from "../../testing/withNews";
import { NewsDetailScreen } from "./NewsDetailScreen";

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual<typeof import("react")>("react");
  return {
    router: { navigate: jest.fn() },
    useLocalSearchParams: jest.fn(),
    // The page is shown for as long as it is mounted.
    useFocusEffect: (effect: () => () => void) => useEffect(effect, [effect]),
  };
});

const params = jest.mocked(useLocalSearchParams);

const item = newsItem({
  url: "https://science.example.test/news/thesis",
  title: "Sessione di laurea",
  type: "graduation",
  author: "Segreteria didattica",
  paragraphs: ["Le domande si presentano online.", "La sessione si tiene a marzo."],
  links: [{ text: "Modulo di domanda", url: "https://science.example.test/form.pdf" }],
});

/** Opens the detail of `url`, with `item` saved on the phone. */
async function openDetail(url: string | undefined, saved: NewsItem[] = [item]) {
  params.mockReturnValue(url === undefined ? {} : { url });
  const store = fakeStore({ [SAVED_NEWS_KEY]: JSON.stringify(saved) });
  await render(withSafeArea(withNews(<NewsDetailScreen />, { store })));
}

describe("NewsDetailScreen", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it("shows every part of the news item", async () => {
    // act
    await openDetail(item.url);

    // assert
    expect(await screen.findByRole("heading", { name: "Sessione di laurea" })).toBeTruthy();
    expect(screen.getByText("Lauree")).toBeTruthy();
    expect(screen.getByText("DS · 10 dic 2026")).toBeTruthy();
    expect(screen.getByText("Firmato da Segreteria didattica")).toBeTruthy();
    expect(screen.getByText("Le domande si presentano online.")).toBeTruthy();
    expect(screen.getByText("La sessione si tiene a marzo.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Togli dalle salvate" })).toBeTruthy();
    expect(screen.queryByText(/si legge sul sito ufficiale/)).toBeNull();
  });

  it("sends to the official page a notice that comes without its text", async () => {
    // act
    await openDetail(item.url, [{ ...item, paragraphs: [], links: [] }]);

    // assert
    expect(await screen.findByRole("heading", { name: "Sessione di laurea" })).toBeTruthy();
    expect(screen.getByText("Il testo di questo avviso si legge sul sito ufficiale.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Apri sul sito ufficiale" })).toBeTruthy();
  });

  it("has no author line when the item is not signed", async () => {
    // act
    await openDetail(item.url, [{ ...item, author: null, links: [] }]);

    // assert
    expect(await screen.findByRole("heading", { name: "Sessione di laurea" })).toBeTruthy();
    expect(screen.queryByText(/^Firmato da/)).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it.each([
    ["a link of the text", "link", "Modulo di domanda", "https://science.example.test/form.pdf"],
    ["the official page", "button", "Apri sul sito ufficiale", item.url],
  ] as const)("opens %s", async (_, role, name, address) => {
    // arrange
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await openDetail(item.url);
    await screen.findByRole("heading", { name: "Sessione di laurea" });

    // act
    await fireEvent.press(screen.getByRole(role, { name }));

    // assert
    expect(openURL).toHaveBeenCalledWith(address);
  });

  it("stays on the item when the phone has no app for a link", async () => {
    // arrange
    const openURL = jest.spyOn(Linking, "openURL").mockRejectedValue(new Error("No app"));
    await openDetail(item.url);
    await screen.findByRole("heading", { name: "Sessione di laurea" });

    // act
    await fireEvent.press(screen.getByRole("link", { name: "Modulo di domanda" }));

    // assert
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "Sessione di laurea" })).toBeTruthy();
  });

  it.each([
    ["an address it does not know", "https://science.example.test/news/unknown"],
    ["no address", undefined],
  ])("says the item is not found for %s", async (_, url) => {
    // act
    await openDetail(url);

    // assert
    expect(screen.getByText("Notizia non trovata")).toBeTruthy();
  });

  it("goes back to the list of the news with the back button", async () => {
    // arrange
    await openDetail(item.url);

    // act
    await fireEvent.press(screen.getByRole("button", { name: "Indietro" }));

    // assert
    expect(router.navigate).toHaveBeenCalledWith("/news");
  });

  it("goes back to the list with the back gesture of the phone, until the page is left", async () => {
    // arrange
    const remove = jest.fn();
    const listen = jest
      .spyOn(BackHandler, "addEventListener")
      .mockReturnValue({ remove } as ReturnType<typeof BackHandler.addEventListener>);
    await openDetail(item.url);

    // act
    const handled = (listen.mock.calls[0][1] as () => boolean)();
    await screen.unmount();

    // assert
    expect(handled).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith("/news");
    expect(remove).toHaveBeenCalled();
  });

  it("finds an item whose address has escapes, as the router gives it back decoded", async () => {
    // arrange
    const closure = { ...item, url: "https://example.test/news/chiusura-dell%E2%80%99ateneo" };

    // act
    await openDetail("https://example.test/news/chiusura-dell’ateneo", [closure]);

    // assert
    expect(await screen.findByRole("heading", { name: "Sessione di laurea" })).toBeTruthy();
  });
});
