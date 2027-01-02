import { answering } from "../../testing/fakeBackend";
import { loadUniversities, loadUniversity, type UniversitySummary } from "./universities";

const catania: UniversitySummary = {
  id: "unict",
  name: { it: "Università di Catania", en: "University of Catania" },
  shortName: "UNICT",
  city: "Catania",
  language: "it",
  accent: { light: "#1746b8", dark: "#9bb8ff" },
  backend: "http://hub.test/",
};

describe("loadUniversities", () => {
  it("gives the universities of the index from the backend", async () => {
    // arrange
    const fakeFetch = answering([catania]);

    // act
    const result = await loadUniversities("http://hub.test", fakeFetch);

    // assert
    expect(result).toEqual({ source: "backend", data: [catania] });
  });

  it.each(["http://hub.test", "http://hub.test/"])(
    "asks the same address when the backend address is %s",
    async (baseUrl) => {
      // arrange
      const fakeFetch = answering([]);

      // act
      await loadUniversities(baseUrl, fakeFetch);

      // assert
      expect(fakeFetch.mock.calls[0][0].url).toBe("http://hub.test/v1/universities");
    },
  );
});

describe("loadUniversity", () => {
  it("asks the backend for the university with the given id", async () => {
    // arrange
    const fakeFetch = answering({});

    // act
    await loadUniversity("http://hub.test", "unict", fakeFetch);

    // assert
    expect(fakeFetch.mock.calls[0][0].url).toBe("http://hub.test/v1/universities/unict");
  });

  it("gives the error, never sample data, for an unknown university", async () => {
    // arrange
    const fakeFetch = answering({ detail: "Unknown university: nowhere" }, 404);

    // act
    const result = await loadUniversity("http://hub.test", "nowhere", fakeFetch);

    // assert
    expect(result).toEqual({ source: "error", answered: true });
  });
});
