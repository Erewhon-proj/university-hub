import {
  artsDepartment,
  sampleCourse,
  sampleUniversity,
  scienceDepartment,
} from "../../testing/sampleUniversity";
import {
  departmentsOf,
  initialSources,
  passesSource,
  selectionOf,
  sourceLabel,
  sourcesOf,
  sourceTree,
  toggleSource,
  type SourceId,
} from "./sources";

const LABELS = {
  wholeDepartment: "Generali del dipartimento",
  otherDepartments: "Altri dipartimenti",
};

describe("sourceTree", () => {
  it("gives the university, the department with its own news and courses, then the others", () => {
    // act
    const tree = sourceTree(sampleUniversity, scienceDepartment, "it", LABELS);

    // assert
    expect(tree).toEqual([
      { id: "university", label: "Università di Esempio", children: [] },
      {
        id: null,
        label: "Dipartimento di Scienze",
        closable: false,
        children: [
          { id: "department:science", label: "Generali del dipartimento", children: [] },
          { id: "course:science:l-01", label: "Astronomia (L-01)", children: [] },
        ],
      },
      {
        id: null,
        label: "Altri dipartimenti",
        heading: true,
        children: [
          {
            id: null,
            label: "Dipartimento di Lettere",
            closable: true,
            children: [{ id: "department:arts", label: "Generali del dipartimento", children: [] }],
          },
        ],
      },
    ]);
  });

  it("has no group of other departments in a university of one department", () => {
    // arrange
    const university = { ...sampleUniversity, departments: [artsDepartment] };

    // act
    const tree = sourceTree(university, artsDepartment, "en", LABELS);

    // assert
    expect(tree.map(({ label }) => label)).toEqual([
      "University of Example",
      "Dipartimento di Lettere",
    ]);
  });
});

describe("toggleSource", () => {
  const [university, department] = sourceTree(sampleUniversity, scienceDepartment, "it", LABELS);

  it.each<[string, SourceId[], SourceId[]]>([
    [
      "selects a whole group",
      ["university"],
      ["university", "department:science", "course:science:l-01"],
    ],
    [
      "selects the rest of a partly selected group",
      ["department:science"],
      ["department:science", "course:science:l-01"],
    ],
    [
      "clears a whole group",
      ["university", "department:science", "course:science:l-01"],
      ["university"],
    ],
  ])("%s", (_case, selected, expected) => {
    // act
    const next = toggleSource(selected, department);

    // assert
    expect(next).toEqual(expected);
  });

  it("selects and clears a single source", () => {
    // act
    const selected = toggleSource([], university);
    const cleared = toggleSource(selected, university);

    // assert
    expect(selected).toEqual(["university"]);
    expect(cleared).toEqual([]);
  });

  it.each<[SourceId[], string]>([
    [[], "none"],
    [["department:science"], "some"],
    [["department:science", "course:science:l-01"], "all"],
  ])("tells how much of a group %j selects", (selected, expected) => {
    // act
    const selection = selectionOf(department, selected);

    // assert
    expect(selection).toBe(expected);
  });
});

describe("initialSources", () => {
  it.each([
    ["with a course", sampleCourse, ["university", "department:science", "course:science:l-01"]],
    ["without a course", null, ["university", "department:science"]],
  ])(
    "selects the university, the department and the chosen course %s",
    (_case, course, expected) => {
      // act
      const selected = initialSources("science", course);

      // assert
      expect(selected).toEqual(expected);
    },
  );
});

describe("departmentsOf", () => {
  it("gives each department a selected source needs, once", () => {
    // act
    const ids = departmentsOf([
      "university",
      "department:science",
      "course:science:l-01",
      "course:arts:l-10",
    ]);

    // assert
    expect(ids).toEqual(["science", "arts"]);
  });
});

describe("the source of an item", () => {
  it.each([
    ["the university", { department: null, courses: [] }, ["university"]],
    ["the whole department", { department: "science", courses: [] }, ["department:science"]],
    [
      "two courses",
      { department: "science", courses: ["l-01", "l-02"] },
      ["course:science:l-01", "course:science:l-02"],
    ],
  ])("belongs to %s", (_case, item, expected) => {
    // act
    const sources = sourcesOf(item);

    // assert
    expect(sources).toEqual(expected);
  });

  it.each<[SourceId[], boolean]>([
    [["course:science:l-02"], true],
    [["course:science:l-01"], true],
    [["course:arts:l-01"], false],
    [["university", "department:science"], false],
  ])("an item of two courses passes the selection %j: %s", (selected, expected) => {
    // act
    const passes = passesSource({ department: "science", courses: ["l-01", "l-02"] }, selected);

    // assert
    expect(passes).toBe(expected);
  });

  it.each([
    ["the university by its name", { department: null, courses: [] }, "Università di Esempio"],
    ["the department by its short name", { department: "science", courses: [] }, "DS"],
    ["another department by its short name", { department: "arts", courses: [] }, "DL"],
    ["a department the index does not have by its id", { department: "x", courses: [] }, "x"],
    [
      "its courses by name, or by id when unknown",
      { department: "science", courses: ["l-01", "x-9"] },
      "Astronomia, x-9",
    ],
  ])("names %s", (_case, item, expected) => {
    // act
    const label = sourceLabel(item, sampleUniversity, "it");

    // assert
    expect(label).toBe(expected);
  });
});
