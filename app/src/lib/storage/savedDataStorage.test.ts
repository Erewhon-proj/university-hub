import { fakeStore } from "../../testing/fakeStore";
import { loadSavedData, parseSavedData, saveData, savedDataKey } from "./savedDataStorage";

const SAVED_AT = "2026-12-30T13:05:00.000Z";

describe("savedDataKey", () => {
  it("gives each university and department its own copy", () => {
    // act
    const key = savedDataKey("channels", "unict", "dmi");

    // assert
    expect(key).toBe("hub.saved.channels.unict.dmi");
  });
});

describe("parseSavedData", () => {
  it.each<[string, unknown, ReturnType<typeof parseSavedData>]>([
    ["a copy", { savedAt: SAVED_AT, data: [1] }, { savedAt: SAVED_AT, data: [1] }],
    ["a copy without its time", { data: [1] }, null],
    ["a copy without data", { savedAt: SAVED_AT }, null],
    ["a time that is not text", { savedAt: 5, data: [1] }, null],
    ["a value that is not an object", "copy", null],
    ["nothing", null, null],
  ])("reads %s", (_case, raw, expected) => {
    // act
    const saved = parseSavedData(raw);

    // assert
    expect(saved).toEqual(expected);
  });
});

describe("loadSavedData", () => {
  it.each<[string, Record<string, string>, ReturnType<typeof parseSavedData>]>([
    ["the copy that was saved", {}, { savedAt: SAVED_AT, data: ["study-room"] }],
    ["nothing when nothing was saved", { other: "x" }, null],
  ])("gives %s", async (_case, initial, expected) => {
    // arrange
    const store = fakeStore(initial);
    if (expected !== null) {
      await saveData(store, "hub.saved.services.unict.dmi", expected);
    }

    // act
    const saved = await loadSavedData(store, "hub.saved.services.unict.dmi");

    // assert
    expect(saved).toEqual(expected);
  });
});
