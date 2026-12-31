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

  it("keeps a news item of a type the app does not know, as other", () => {
    // arrange
    const raw = [{ ...newsItem({ url: "a" }), type: "canteen" }, newsItem({ url: "b" })];

    // act
    const saved = parseSaved(raw);

    // assert
    expect(saved.map(({ url, type }) => [url, type])).toEqual([
      ["a", "other"],
      ["b", newsItem().type],
    ]);
  });

  it.each([
    ["an item without a title", { ...newsItem(), title: undefined }],
    ["an item with a broken date", newsItem({ publishedAt: "ieri" })],
    ["an item without a type", { ...newsItem(), type: undefined }],
    ["an item with a broken link", { ...newsItem(), links: [{ text: "Bando" }] }],
    ["an item with a number as course", { ...newsItem(), courses: [1] }],
    ["an empty entry", null],
  ])("leaves out %s and keeps the others", (_case, broken) => {
    // arrange
    const kept = newsItem({ url: "kept" });

    // act
    const saved = parseSaved([broken, kept]);

    // assert
    expect(saved).toEqual([kept]);
  });

  it("reads nothing from something that is not a list", () => {
    // act
    const saved = parseSaved({ url: "a" });

    // assert
    expect(saved).toEqual([]);
  });
});
