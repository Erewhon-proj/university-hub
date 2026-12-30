import { newsItem } from "../../testing/newsItem";
import { isSaved, parseSaved, toggleSaved } from "./saved";

const older = newsItem({ url: "older", publishedAt: "2026-12-01T09:00:00Z" });
const newer = newsItem({ url: "newer", publishedAt: "2026-12-20T09:00:00Z" });

describe("toggleSaved", () => {
  it("saves a news item whole, newest first", () => {
    // act
    const saved = toggleSaved([older], newer);

    // assert
    expect(saved).toEqual([newer, older]);
    expect(isSaved(saved, "newer")).toBe(true);
  });

  it("removes a saved news item", () => {
    // act
    const saved = toggleSaved([newer, older], newer);

    // assert
    expect(saved).toEqual([older]);
    expect(isSaved(saved, "newer")).toBe(false);
  });
});

describe("parseSaved", () => {
  it("reads stored saved news", () => {
    // arrange
    const raw = [
      newsItem({ author: "Teacher Uno", links: [{ text: "Bando", url: "https://x.test" }] }),
    ];

    // act
    const saved = parseSaved(JSON.parse(JSON.stringify(raw)));

    // assert
    expect(saved).toEqual(raw);
  });

  it.each([
    ["something that is not a list", { url: "a" }],
    ["an item without a title", [{ ...newsItem(), title: undefined }]],
    ["an item with a broken date", [newsItem({ publishedAt: "ieri" })]],
    ["an item of an unknown type", [{ ...newsItem(), type: "canteen" }]],
    ["an item with a broken link", [{ ...newsItem(), links: [{ text: "Bando" }] }]],
    ["an item with a number as course", [{ ...newsItem(), courses: [1] }]],
    ["an empty entry", [null]],
  ])("refuses %s", (_case, raw) => {
    // act
    const parse = () => parseSaved(raw);

    // assert
    expect(parse).toThrow();
  });
});
