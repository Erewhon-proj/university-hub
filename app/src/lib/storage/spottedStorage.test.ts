import { fakeStore } from "../../testing/fakeStore";
import { loadSeenMarks, parseSeenMarks, saveSeenMarks, SPOTTED_SEEN_KEY } from "./spottedStorage";

describe("parseSeenMarks", () => {
  it.each([
    ["channels and numbers", { Spotted_Test: 12, Other: 0 }, { Spotted_Test: 12, Other: 0 }],
    ["no channel", {}, {}],
    ["a number that is not whole", { Spotted_Test: 1.5 }, null],
    ["a negative number", { Spotted_Test: -1 }, null],
    ["a number written as text", { Spotted_Test: "12" }, null],
    ["a list", [12], null],
    ["nothing", null, null],
  ])("reads %s", (_case, raw, expected) => {
    // act
    const marks = parseSeenMarks(raw);

    // assert
    expect(marks).toEqual(expected);
  });
});

describe("the stored Spotted marks", () => {
  it("gives back the marks it saved", async () => {
    // arrange
    const store = fakeStore();

    // act
    await saveSeenMarks(store, { Spotted_Test: 12 });
    const loaded = await loadSeenMarks(store);

    // assert
    expect(loaded).toEqual({ Spotted_Test: 12 });
    expect(store.saved.get(SPOTTED_SEEN_KEY)).toBe('{"Spotted_Test":12}');
  });

  it("gives null when nothing is stored", async () => {
    // act
    const loaded = await loadSeenMarks(fakeStore());

    // assert
    expect(loaded).toBeNull();
  });
});
