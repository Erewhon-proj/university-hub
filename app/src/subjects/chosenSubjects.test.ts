import { gravity, mechanics } from "../testing/sampleSubjects";
import {
  addManualSubject,
  isChosen,
  listKey,
  parseSubjectLists,
  removeSubject,
  subjectsOf,
  toggleSubject,
  type ChosenSubject,
  type ManualSubject,
  type SubjectLists,
} from "./chosenSubjects";

const bachelor = listKey("example", "science", "l-01");
const master = listKey("example", "science", "lm-01");

const chosenMechanics: ChosenSubject = { ...mechanics, id: mechanics.code };
const history: ManualSubject = { name: "Storia", credits: 6, years: [], semester: null };

function manual(number: number): ChosenSubject {
  return { ...history, id: `manual-${number}`, code: null };
}

describe("listKey", () => {
  it("gives a department without courses a list of its own", () => {
    // arrange
    const places: [string, string, string | null][] = [
      ["example", "arts", null],
      ["example", "science", "l-01"],
      ["example", "science", "lm-01"],
      ["other", "science", "l-01"],
    ];

    // act
    const keys = places.map(([university, department, course]) =>
      listKey(university, department, course),
    );

    // assert
    expect(new Set(keys).size).toBe(places.length);
  });
});

describe("toggleSubject", () => {
  it("adds a copy of the subject only to the list of its course", () => {
    // arrange
    const lists: SubjectLists = { [master]: [manual(1)] };

    // act
    const next = toggleSubject(lists, bachelor, mechanics);

    // assert
    expect(next).toEqual({ [master]: [manual(1)], [bachelor]: [chosenMechanics] });
  });

  it("removes a subject that is already chosen and keeps the others", () => {
    // arrange
    const lists = toggleSubject({ [bachelor]: [chosenMechanics] }, bachelor, gravity);

    // act
    const next = toggleSubject(lists, bachelor, gravity);

    // assert
    expect(next).toEqual({ [bachelor]: [chosenMechanics] });
  });
});

describe("addManualSubject", () => {
  it.each([
    { name: "the first of a list", before: [], expectedId: "manual-1" },
    { name: "after a subject of the catalogue", before: [chosenMechanics], expectedId: "manual-1" },
    { name: "after a removal", before: [manual(1), manual(3)], expectedId: "manual-4" },
  ])("gives a free id to $name", ({ before, expectedId }) => {
    // arrange
    const lists: SubjectLists = { [bachelor]: before };

    // act
    const next = addManualSubject(lists, bachelor, history);

    // assert
    expect(subjectsOf(next, bachelor)).toEqual([
      ...before,
      { ...history, id: expectedId, code: null },
    ]);
  });

  it("is not taken for the subject of the catalogue with the same name", () => {
    // arrange
    const sameName = { ...history, name: mechanics.name };

    // act
    const lists = addManualSubject({}, bachelor, sameName);

    // assert
    expect(isChosen(subjectsOf(lists, bachelor), mechanics)).toBe(false);
  });
});

describe("removeSubject", () => {
  it("removes only the subject with that id", () => {
    // arrange
    const lists: SubjectLists = { [bachelor]: [chosenMechanics, manual(1), manual(2)] };

    // act
    const next = removeSubject(lists, bachelor, "manual-1");

    // assert
    expect(next).toEqual({ [bachelor]: [chosenMechanics, manual(2)] });
  });
});

describe("parseSubjectLists", () => {
  it("reads back what was stored", () => {
    // arrange
    const lists: SubjectLists = { [bachelor]: [chosenMechanics, manual(1)], [master]: [] };

    // act
    const read = parseSubjectLists(JSON.parse(JSON.stringify(lists)));

    // assert
    expect(read).toEqual(lists);
  });

  it.each([
    { name: "no id", broken: { ...manual(2), id: undefined } },
    { name: "a code of another type", broken: { ...manual(2), code: 12 } },
    { name: "no name", broken: { ...manual(2), name: null } },
    { name: "credits as a text", broken: { ...manual(2), credits: "6" } },
    { name: "a year as a text", broken: { ...manual(2), years: ["1"] } },
    { name: "an unknown semester", broken: { ...manual(2), semester: "third" } },
    { name: "another type", broken: "Storia" },
  ])("leaves out only the subject with $name", ({ broken }) => {
    // arrange
    const stored = { [bachelor]: [chosenMechanics, broken, manual(1)] };

    // act
    const read = parseSubjectLists(stored);

    // assert
    expect(read).toEqual({ [bachelor]: [chosenMechanics, manual(1)] });
  });

  it.each([
    { name: "nothing readable", stored: null, expected: {} },
    { name: "a list instead of the lists", stored: [manual(1)], expected: {} },
    { name: "a list of another type", stored: { [bachelor]: 3 }, expected: { [bachelor]: [] } },
  ])("starts again from empty with $name", ({ stored, expected }) => {
    // act
    const read = parseSubjectLists(stored);

    // assert
    expect(read).toEqual(expected);
  });
});
