import { artsDepartment, scienceDepartment } from "../../testing/sampleUniversity";
import { ALL_TYPES } from "./filters";
import { sampleFeed } from "./sampleNews";

describe("sampleFeed", () => {
  it("gives news of the university, the department and its courses, of every type", () => {
    // act
    const { news } = sampleFeed(scienceDepartment);

    // assert
    expect(news.some((item) => item.department === null)).toBe(true);
    expect(news.some((item) => item.department === "science" && item.courses.length === 0)).toBe(
      true,
    );
    expect(news.some((item) => item.courses.includes("l-01"))).toBe(true);
    expect(new Set(news.map((item) => item.type))).toEqual(new Set(ALL_TYPES));
  });

  it("gives news newest first, with invented addresses only", () => {
    // act
    const { news } = sampleFeed(scienceDepartment);

    // assert
    const dates = news.map((item) => Date.parse(item.publishedAt));
    expect(dates).toEqual([...dates].sort((first, second) => second - first));
    expect(news.every((item) => item.url.startsWith("https://example.org/"))).toBe(true);
  });

  it("gives department news for course places when the department has no courses", () => {
    // act
    const { news } = sampleFeed(artsDepartment);

    // assert
    expect(news.every((item) => item.courses.length === 0)).toBe(true);
  });
});
