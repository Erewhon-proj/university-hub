import type { DataResult } from "../../lib/api/dataSource";
import type { KeyValueStore } from "../../lib/storage/keyValueStore";
import { savedDataKey } from "../../lib/storage/savedDataStorage";
import { fakeStore } from "../../testing/fakeStore";
import { savedAtText, savedCopyWhileChecking, withSavedCopy } from "./savedCopy";

const NOW = new Date("2026-12-30T13:05:00.000Z");
const EARLIER = "2026-12-29T08:00:00.000Z";
const PLACE = { universityId: "unict", departmentId: "dmi" };
const KEY = savedDataKey("services", "unict", "dmi");

function storeWithCopy(data: string[]) {
  return fakeStore({ [KEY]: JSON.stringify({ savedAt: EARLIER, data }) });
}

describe("savedCopyWhileChecking", () => {
  it.each<[string, KeyValueStore, DataResult<string[]> | null]>([
    [
      "the copy, marked as checking, when there is one",
      storeWithCopy(["study-room"]),
      { source: "saved", data: ["study-room"], savedAt: EARLIER, checking: true },
    ],
    ["nothing when there is no copy", fakeStore(), null],
  ])("gives %s", async (_case, store, expected) => {
    // act
    const result = await savedCopyWhileChecking<string[]>({ store, kind: "services" }, PLACE);

    // assert
    expect(result).toEqual(expected);
  });
});

describe("withSavedCopy", () => {
  it("keeps an answer of the backend on the device", async () => {
    // arrange
    const store = fakeStore();

    // act
    const result = await withSavedCopy(
      { source: "backend", data: ["study-room"] },
      { store, kind: "services" },
      PLACE,
      NOW,
    );

    // assert
    expect(result).toEqual({ source: "backend", data: ["study-room"] });
    expect(JSON.parse(store.saved.get(KEY) ?? "null")).toEqual({
      savedAt: NOW.toISOString(),
      data: ["study-room"],
    });
  });

  it("still gives the answer when it cannot be kept", async () => {
    // arrange
    const store: KeyValueStore = {
      getItem: async () => null,
      setItem: () => Promise.reject(new Error("The storage is full")),
    };

    // act
    const result = await withSavedCopy(
      { source: "backend", data: ["study-room"] },
      { store, kind: "services" },
      PLACE,
      NOW,
    );

    // assert
    expect(result).toEqual({ source: "backend", data: ["study-room"] });
  });

  it.each<[string, DataResult<string[]>, string[] | null, DataResult<string[]>]>([
    [
      "the saved copy when the backend does not answer",
      { source: "error" },
      ["study-room"],
      { source: "saved", data: ["study-room"], savedAt: EARLIER },
    ],
    [
      "the error when the backend does not answer and there is no copy",
      { source: "error" },
      null,
      { source: "error" },
    ],
    [
      "the error, not the copy, when the backend answers with an error",
      { source: "error", answered: true },
      ["study-room"],
      { source: "error", answered: true },
    ],
    [
      "the sample data as it is, without keeping it",
      { source: "demo", data: ["sample"] },
      null,
      { source: "demo", data: ["sample"] },
    ],
  ])("gives %s", async (_case, loaded, copy, expected) => {
    // arrange
    const store = copy === null ? fakeStore() : storeWithCopy(copy);

    // act
    const result = await withSavedCopy(loaded, { store, kind: "services" }, PLACE, NOW);

    // assert
    expect(result).toEqual(expected);
    expect(store.saved.has(KEY)).toBe(copy !== null);
  });
});

describe("savedAtText", () => {
  it.each([
    ["a time, in local time", new Date(2026, 11, 3, 9, 5).toISOString(), "03/12 09:05"],
    ["nothing for a broken time", "yesterday", ""],
  ])("writes %s", (_case, savedAt, expected) => {
    // act
    const text = savedAtText(savedAt);

    // assert
    expect(text).toBe(expected);
  });
});
