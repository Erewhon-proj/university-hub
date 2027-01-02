import { gravity, mechanics } from "../testing/sampleSubjects";
import { sampleOrigin } from "../testing/sampleUniversity";
import {
  addManualSubject,
  addSubject,
  addSubjects,
  listKey,
  parseSubjectLists,
  removeSubject,
  setResult,
  subjectId,
  subjectsOf,
  type ChosenSubject,
  type ManualSubject,
  type SubjectLists,
} from "./chosenSubjects";
import type { ExamResult } from "./results";
import type { SubjectOrigin } from "./subjectOrigin";

const bachelor = listKey("example", "science", "l-01");
const master = listKey("example", "science", "lm-01");

const chosenMechanics: ChosenSubject = {
  ...mechanics,
  id: mechanics.code,
  origin: null,
  result: null,
};
/** The same course in another university. */
const elsewhere: SubjectOrigin = { ...sampleOrigin, universityId: "other" };
const history: ManualSubject = { name: "Storia", credits: 6, years: [], semester: null };

function manual(number: number): ChosenSubject {
  return { ...history, id: `manual-${number}`, code: null, origin: null, result: null };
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

describe("subjectId", () => {
  it.each<{ name: string; key: string; origin: SubjectOrigin | null; expected: string }>([
    { name: "of the own course", key: bachelor, origin: null, expected: "1001" },
    { name: "of the same university", key: master, origin: sampleOrigin, expected: "1001" },
    { name: "of another university", key: master, origin: elsewhere, expected: "other/1001" },
    {
      name: "of a university whose id starts the same",
      key: listKey("example-2", "science", "l-01"),
      origin: sampleOrigin,
      expected: "example/1001",
    },
  ])("names a subject $name", ({ key, origin, expected }) => {
    // act
    const id = subjectId(key, mechanics.code, origin);

    // assert
    expect(id).toBe(expected);
  });
});

describe("addSubject", () => {
  it("adds a copy of the subject only to the list of its course", () => {
    // arrange
    const lists: SubjectLists = { [master]: [manual(1)] };

    // act
    const next = addSubject(lists, bachelor, mechanics, null);

    // assert
    expect(next).toEqual({ [master]: [manual(1)], [bachelor]: [chosenMechanics] });
  });

  it("keeps the course a subject was taken from", () => {
    // act
    const next = addSubject({}, master, mechanics, sampleOrigin);

    // assert
    expect(next).toEqual({ [master]: [{ ...chosenMechanics, origin: sampleOrigin }] });
  });

  it.each<{ name: string; before: SubjectOrigin | null; after: SubjectOrigin | null }>([
    { name: "from the same catalogue", before: null, after: null },
    { name: "from another course after the own one", before: null, after: sampleOrigin },
    { name: "from the own course after another one", before: sampleOrigin, after: null },
  ])("keeps a subject added again $name once, as it was", ({ before, after }) => {
    // arrange
    const lists: SubjectLists = { [master]: [{ ...chosenMechanics, origin: before, result: 28 }] };

    // act
    const next = addSubject(lists, master, mechanics, after);

    // assert
    expect(next).toEqual(lists);
  });

  it("keeps apart two subjects with the same code in two universities", () => {
    // arrange
    const lists: SubjectLists = { [master]: [chosenMechanics] };

    // act
    const next = addSubject(lists, master, mechanics, elsewhere);

    // assert
    expect(next).toEqual({
      [master]: [chosenMechanics, { ...chosenMechanics, id: "other/1001", origin: elsewhere }],
    });
  });
});

describe("addSubjects", () => {
  it("adds the missing subjects and keeps the result of one already there", () => {
    // arrange
    const graded = { ...chosenMechanics, result: 28 };

    // act
    const next = addSubjects({ [bachelor]: [graded] }, bachelor, [gravity, mechanics], null);

    // assert
    expect(next).toEqual({
      [bachelor]: [graded, { ...gravity, id: gravity.code, origin: null, result: null }],
    });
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
      { ...history, id: expectedId, code: null, origin: null, result: null },
    ]);
  });

  it("is not taken for the subject of the catalogue with the same name", () => {
    // arrange
    const sameName = { ...history, name: mechanics.name };

    // act
    const lists = addManualSubject({}, bachelor, sameName);

    // assert
    expect(subjectsOf(lists, bachelor).map(({ id }) => id)).not.toContain(
      subjectId(bachelor, mechanics.code, null),
    );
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

describe("setResult", () => {
  it.each<{ name: string; before: ExamResult | null; after: ExamResult | null }>([
    { name: "records a result", before: null, after: 27 },
    { name: "replaces a result", before: 27, after: "honours" },
    { name: "takes a result away", before: "passed", after: null },
  ])("$name only in that subject and that course", ({ before, after }) => {
    // arrange
    const lists: SubjectLists = {
      [bachelor]: [{ ...manual(1), result: before }, manual(2)],
      [master]: [manual(1)],
    };

    // act
    const next = setResult(lists, bachelor, "manual-1", after);

    // assert
    expect(next).toEqual({
      [bachelor]: [{ ...manual(1), result: after }, manual(2)],
      [master]: [manual(1)],
    });
  });
});

describe("parseSubjectLists", () => {
  it("reads back what was stored", () => {
    // arrange
    const lists: SubjectLists = {
      [bachelor]: [chosenMechanics, { ...manual(1), result: 27 }],
      [master]: [
        { ...manual(1), result: "honours" },
        { ...chosenMechanics, origin: sampleOrigin },
      ],
    };

    // act
    const read = parseSubjectLists(JSON.parse(JSON.stringify(lists)));

    // assert
    expect(read).toEqual(lists);
  });

  it.each([
    { name: "no result, as the first versions stored it", result: undefined },
    { name: "a grade over the highest", result: 31 },
    { name: "a grade as a text", result: "27" },
  ])("keeps a subject with $name, still to be taken", ({ result }) => {
    // arrange
    const stored = { [bachelor]: [{ ...manual(1), result }] };

    // act
    const read = parseSubjectLists(stored);

    // assert
    expect(read).toEqual({ [bachelor]: [manual(1)] });
  });

  it.each([
    { name: "no origin, as the first versions stored it", origin: undefined },
    { name: "an unreadable origin", origin: { universityId: "example" } },
  ])("keeps a subject with $name, and its result", ({ origin }) => {
    // arrange
    const stored = { [bachelor]: [{ ...chosenMechanics, origin, result: 27 }] };

    // act
    const read = parseSubjectLists(stored);

    // assert
    expect(read).toEqual({ [bachelor]: [{ ...chosenMechanics, result: 27 }] });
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
