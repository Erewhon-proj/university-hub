import { fakeStore } from "../../testing/fakeStore";
import { sampleUniversity } from "../../testing/sampleUniversity";
import { loadStoredUniversity, saveUniversity, UNIVERSITY_KEY } from "./universityStorage";

describe("loadStoredUniversity and saveUniversity", () => {
  it("give back the university that was saved", async () => {
    // arrange
    const store = fakeStore();

    // act
    await saveUniversity(store, sampleUniversity);
    const loaded = await loadStoredUniversity(store);

    // assert
    expect(loaded).toEqual(sampleUniversity);
  });

  it.each([
    ["nothing is stored", {}],
    ["the stored text is not JSON", { [UNIVERSITY_KEY]: "{" }],
    ["the stored value is not a university", { [UNIVERSITY_KEY]: '{"id":"example"}' }],
  ])("give null when %s", async (_case, stored) => {
    // arrange
    const store = fakeStore(stored);

    // act
    const loaded = await loadStoredUniversity(store);

    // assert
    expect(loaded).toBeNull();
  });
});
