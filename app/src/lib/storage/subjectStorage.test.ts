import type { CatalogueCopy } from "../../subjects/catalogue";
import type { SubjectLists } from "../../subjects/chosenSubjects";
import { fakeStore } from "../../testing/fakeStore";
import { gravity, sampleCatalogue } from "../../testing/sampleSubjects";
import {
  CATALOGUE_KEY,
  loadCatalogueCopy,
  loadSubjectLists,
  saveCatalogueCopy,
  saveSubjectLists,
  SUBJECTS_KEY,
} from "./subjectStorage";

const key = "example/science/l-01";
const lists: SubjectLists = { [key]: [{ ...gravity, id: gravity.code, origin: null, result: 27 }] };
const copy: CatalogueCopy = { key, catalogue: sampleCatalogue };

describe("loadSubjectLists and saveSubjectLists", () => {
  it("give back the lists that were saved", async () => {
    // arrange
    const store = fakeStore();

    // act
    await saveSubjectLists(store, lists);
    const loaded = await loadSubjectLists(store);

    // assert
    expect(loaded).toEqual(lists);
  });

  it("give no list when nothing is stored", async () => {
    // act
    const loaded = await loadSubjectLists(fakeStore());

    // assert
    expect(loaded).toEqual({});
  });
});

describe("loadCatalogueCopy and saveCatalogueCopy", () => {
  it("give back the copy that was saved", async () => {
    // arrange
    const store = fakeStore();

    // act
    await saveCatalogueCopy(store, copy);
    const loaded = await loadCatalogueCopy(store);

    // assert
    expect(loaded).toEqual(copy);
  });

  it("give no copy when nothing is stored", async () => {
    // act
    const loaded = await loadCatalogueCopy(fakeStore());

    // assert
    expect(loaded).toBeNull();
  });

  it("keep the chosen subjects when the stored catalogue is broken", async () => {
    // arrange
    const store = fakeStore({
      [SUBJECTS_KEY]: JSON.stringify(lists),
      [CATALOGUE_KEY]: "{ broken",
    });

    // act
    const loaded = [await loadCatalogueCopy(store), await loadSubjectLists(store)];

    // assert
    expect(loaded).toEqual([null, lists]);
  });
});
