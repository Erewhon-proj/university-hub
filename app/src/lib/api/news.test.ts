import { answering, answeringPaths, failingNetwork } from "../../testing/fakeBackend";
import { newsItem } from "../../testing/newsItem";
import { loadNews, type NewsFeed } from "./news";

const feed: NewsFeed = { news: [newsItem()], collectedAt: "2026-12-30T08:00:00Z" };
const sample: NewsFeed = { news: [], collectedAt: null };

describe("loadNews", () => {
  it("gives the news of the department from the backend", async () => {
    // arrange
    const fakeFetch = answeringPaths({ "/v1/departments/science/news": feed });

    // act
    const result = await loadNews("http://hub.test", "science", sample, fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: feed });
  });

  it("gives the sample news, marked demo, to a university without a backend", async () => {
    // arrange
    const fakeFetch = answering(feed);

    // act
    const result = await loadNews(null, "science", sample, fakeFetch);

    // assert
    expect(result).toEqual({ source: "demo", data: sample });
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it.each([
    [
      "the department is unknown",
      answering({ detail: "Department 'x' not found" }, 404),
      { source: "error", answered: true },
    ],
    ["the network fails", failingNetwork(), { source: "error" }],
  ])("gives the error, never sample data, when %s", async (_case, fakeFetch, expected) => {
    // act
    const result = await loadNews("http://hub.test", "x", sample, fakeFetch);

    // assert
    expect(result).toEqual(expected);
  });
});
