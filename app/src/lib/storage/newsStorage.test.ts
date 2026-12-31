import { defaultFilters, type StoredFilters } from "../../features/news/filters";
import { fakeStore } from "../../testing/fakeStore";
import { newsItem } from "../../testing/newsItem";
import { sampleCourse } from "../../testing/sampleUniversity";
import type { KeyValueStore } from "./keyValueStore";
import {
  loadNewsFilters,
  loadSavedNews,
  NEWS_FILTERS_KEY,
  SAVED_NEWS_KEY,
  saveNewsFilters,
  saveSavedNews,
} from "./newsStorage";

/** A store whose reading fails, as on a browser that blocks local storage. */
function unreadableStore(): KeyValueStore {
  return { ...fakeStore(), getItem: () => Promise.reject(new Error("storage is blocked")) };
}

describe("the stored news filters", () => {
  it("gives back the filters it saved", async () => {
    // arrange
    const store = fakeStore();
    const filters: StoredFilters = {
      departmentId: "science",
      courseId: "l-01",
      filters: defaultFilters("science", sampleCourse),
    };

    // act
    await saveNewsFilters(store, filters);
    const loaded = await loadNewsFilters(store);

    // assert
    expect(loaded).toEqual(filters);
    expect(store.saved.has(NEWS_FILTERS_KEY)).toBe(true);
  });

  it.each([
    ["nothing is stored", () => fakeStore()],
    ["the stored value has another shape", () => fakeStore({ [NEWS_FILTERS_KEY]: '{"a":1}' })],
    ["the store cannot be read", unreadableStore],
  ])("gives null when %s", async (_case, makeStore) => {
    // act
    const loaded = await loadNewsFilters(makeStore());

    // assert
    expect(loaded).toBeNull();
  });
});

describe("the saved news", () => {
  it("gives back the news it saved, whole", async () => {
    // arrange
    const store = fakeStore();
    const saved = [newsItem({ author: "Teacher Uno" })];

    // act
    await saveSavedNews(store, saved);
    const loaded = await loadSavedNews(store);

    // assert
    expect(loaded).toEqual(saved);
    expect(store.saved.has(SAVED_NEWS_KEY)).toBe(true);
  });

  it.each([
    ["nothing is stored", () => fakeStore()],
    ["the stored value has another shape", () => fakeStore({ [SAVED_NEWS_KEY]: '{"a":1}' })],
  ])("gives an empty list when %s", async (_case, makeStore) => {
    // act
    const loaded = await loadSavedNews(makeStore());

    // assert
    expect(loaded).toEqual([]);
  });
});
