import { fireEvent, render, screen } from "@testing-library/react-native";
import { Pressable, Text } from "react-native";

import type { NewsFeed } from "../../lib/api/news";
import { NEWS_FILTERS_KEY, SAVED_NEWS_KEY } from "../../lib/storage/newsStorage";
import { useUniversity } from "../../university/UniversityContext";
import { answeringPaths, failingNetwork } from "../../testing/fakeBackend";
import { fakeStore } from "../../testing/fakeStore";
import { newsItem } from "../../testing/newsItem";
import { artsDepartment } from "../../testing/sampleUniversity";
import { universityWithBackend, withNews } from "../../testing/withNews";
import { ALL_TYPES } from "./filters";
import { useNews } from "./NewsContext";

const item = newsItem({ url: "https://science.example.test/news/1", title: "Dal backend" });
const feed: NewsFeed = { news: [item], collectedAt: "2026-12-30T08:00:00Z" };
const backendFeed = () => answeringPaths({ "/v1/departments/science/news": feed });
const kept = newsItem({ url: "https://science.example.test/news/old", title: "Salvata" });

/** Shows the state on lines of text and has a button for each function. */
function Probe() {
  const news = useNews();
  const { changeCourse } = useUniversity();
  const titles =
    news.result === undefined
      ? "loading"
      : news.result.source === "error"
        ? "error"
        : `${news.result.source}: ${news.result.data.news.map(({ title }) => title).join(", ")}`;
  const buttons = {
    reload: news.reload,
    "only exams": () => news.setFilters({ ...news.filters, types: ["exams"] }),
    reset: news.resetFilters,
    "toggle backend item": () => news.toggle(item),
    "choose arts": () => changeCourse(artsDepartment.id, null),
    "pick arts": () =>
      news.setFilters({ ...news.filters, sources: [...news.filters.sources, "department:arts"] }),
  };
  return (
    <>
      <Text>{titles}</Text>
      <Text>{`sources ${news.filters.sources.join(" ")}`}</Text>
      <Text>{`types ${news.filters.types.join(" ")}`}</Text>
      <Text>{`saved ${news.saved.map(({ title }) => title).join(", ")}`}</Text>
      <Text>{`failed ${news.failed.map(({ id }) => id).join(" ")}`}</Text>
      <Text>{`found ${news.find(kept.url)?.title ?? "-"} ${news.find(item.url)?.title ?? "-"}`}</Text>
      {Object.entries(buttons).map(([name, onPress]) => (
        <Pressable key={name} role="button" aria-label={name} onPress={onPress} />
      ))}
    </>
  );
}

async function press(name: string) {
  await fireEvent.press(screen.getByRole("button", { name }));
}

describe("NewsProvider", () => {
  // The time limit of a request must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("loads the news of the chosen department from the backend", async () => {
    // act
    await render(
      withNews(<Probe />, { university: universityWithBackend, newsFetch: backendFeed() }),
    );

    // assert
    expect(await screen.findByText("backend: Dal backend")).toBeTruthy();
  });

  it("gives sample news marked demo to a university without a backend", async () => {
    // act
    await render(withNews(<Probe />));

    // assert
    expect(await screen.findByText(/^demo: Borse di studio/)).toBeTruthy();
  });

  it("gives the error when the backend fails, and loads again on reload", async () => {
    // arrange
    const newsFetch = failingNetwork();
    await render(withNews(<Probe />, { university: universityWithBackend, newsFetch }));
    await screen.findByText("error");

    // act
    await press("reload");

    // assert
    expect(await screen.findByText("error")).toBeTruthy();
    expect(newsFetch).toHaveBeenCalledTimes(2);
  });

  it("starts from the default filters and stores a change with the choice", async () => {
    // arrange
    const store = fakeStore();
    await render(withNews(<Probe />, { store }));
    expect(
      screen.getByText("sources university department:science course:science:l-01"),
    ).toBeTruthy();

    // act
    await press("only exams");

    // assert
    expect(screen.getByText("types exams")).toBeTruthy();
    expect(JSON.parse(store.saved.get(NEWS_FILTERS_KEY) ?? "null")).toMatchObject({
      departmentId: "science",
      courseId: "l-01",
      filters: { types: ["exams"] },
    });
  });

  it("goes back to the defaults on reset", async () => {
    // arrange
    await render(withNews(<Probe />));
    await press("only exams");

    // act
    await press("reset");

    // assert
    expect(screen.getByText(`types ${ALL_TYPES.join(" ")}`)).toBeTruthy();
  });

  it("goes back to the defaults of a new department after a change", async () => {
    // arrange
    await render(withNews(<Probe />));
    await press("only exams");

    // act
    await press("choose arts");

    // assert
    expect(screen.getByText("sources university department:arts")).toBeTruthy();
    expect(screen.getByText(`types ${ALL_TYPES.join(" ")}`)).toBeTruthy();
  });

  it("reads the stored filters of the same choice", async () => {
    // arrange
    const stored = {
      departmentId: "science",
      courseId: "l-01",
      filters: { sources: ["university"], types: ["events"], period: { kind: "all" } },
    };
    const store = fakeStore({ [NEWS_FILTERS_KEY]: JSON.stringify(stored) });

    // act
    await render(withNews(<Probe />, { store }));

    // assert
    expect(await screen.findByText("sources university")).toBeTruthy();
    expect(screen.getByText("types events")).toBeTruthy();
  });

  it("saves a news item whole, next to one the backend no longer has", async () => {
    // arrange
    const store = fakeStore({ [SAVED_NEWS_KEY]: JSON.stringify([kept]) });
    await render(
      withNews(<Probe />, { store, university: universityWithBackend, newsFetch: backendFeed() }),
    );
    await screen.findByText("backend: Dal backend");

    // act
    await press("toggle backend item");

    // assert
    expect(screen.getByText(/^saved /).props.children).toContain("Dal backend");
    expect(screen.getByText("found Salvata Dal backend")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SAVED_NEWS_KEY) ?? "[]")).toEqual([kept, item]);
  });

  it("removes a saved news item", async () => {
    // arrange
    const store = fakeStore({ [SAVED_NEWS_KEY]: JSON.stringify([kept, item]) });
    await render(
      withNews(<Probe />, { store, university: universityWithBackend, newsFetch: backendFeed() }),
    );
    await screen.findByText("backend: Dal backend");
    await screen.findByText(/^saved .*Dal backend/);

    // act
    await press("toggle backend item");

    // assert
    expect(screen.getByText("saved Salvata")).toBeTruthy();
    expect(JSON.parse(store.saved.get(SAVED_NEWS_KEY) ?? "[]")).toEqual([kept]);
  });

  describe("with another department", () => {
    const artsItem = newsItem({
      url: "https://arts.example.test/news/1",
      department: "arts",
      title: "Da Lettere",
    });
    const artsFeed: NewsFeed = { news: [artsItem], collectedAt: "2026-12-30T07:00:00Z" };

    function paths(arts: NewsFeed | undefined) {
      return answeringPaths({
        "/v1/departments/science/news": feed,
        ...(arts === undefined ? {} : { "/v1/departments/arts/news": arts }),
      });
    }

    it("loads it only once it is picked, and only once", async () => {
      // arrange
      const newsFetch = paths(artsFeed);
      await render(withNews(<Probe />, { university: universityWithBackend, newsFetch }));
      await screen.findByText("backend: Dal backend");
      expect(newsFetch).toHaveBeenCalledTimes(1);

      // act
      await press("pick arts");
      await press("only exams");

      // assert
      expect(await screen.findByText("backend: Dal backend, Da Lettere")).toBeTruthy();
      expect(newsFetch).toHaveBeenCalledTimes(2);
      expect(new URL(newsFetch.mock.calls[1][0].url).pathname).toBe("/v1/departments/arts/news");
    });

    it("names it when it fails and keeps the news of the chosen department", async () => {
      // arrange
      const newsFetch = paths(undefined);
      await render(withNews(<Probe />, { university: universityWithBackend, newsFetch }));
      await screen.findByText("backend: Dal backend");

      // act
      await press("pick arts");

      // assert
      expect(await screen.findByText("failed arts")).toBeTruthy();
      expect(screen.getByText("backend: Dal backend")).toBeTruthy();
    });

    it("loads both again on reload", async () => {
      // arrange
      const newsFetch = paths(artsFeed);
      await render(withNews(<Probe />, { university: universityWithBackend, newsFetch }));
      await press("pick arts");
      await screen.findByText("backend: Dal backend, Da Lettere");

      // act
      await press("reload");

      // assert
      expect(await screen.findByText("backend: Dal backend, Da Lettere")).toBeTruthy();
      expect(newsFetch).toHaveBeenCalledTimes(4);
    });
  });
});
