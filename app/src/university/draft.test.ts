import { artsDepartment, sampleUniversity, scienceDepartment } from "../testing/sampleUniversity";
import type { University } from "../lib/api/universities";
import type { ChoiceStep } from "./choice";
import type { Connection } from "./connection";
import {
  previousDraft,
  startState,
  withCurrentData,
  type ChoiceDraft,
  type StartState,
} from "./draft";

const departmentDraft: ChoiceDraft = { step: "department", university: sampleUniversity };
const courseDraft: ChoiceDraft = {
  step: "course",
  university: sampleUniversity,
  department: scienceDepartment,
};

describe("previousDraft", () => {
  it.each<[string, ChoiceDraft, ChoiceStep, ChoiceDraft | null]>([
    ["nothing before the first step", { step: "university" }, "university", null],
    ["the university before the department", departmentDraft, "university", { step: "university" }],
    ["the department before the course", courseDraft, "university", departmentDraft],
    ["nothing before a change of course", courseDraft, "course", null],
  ])("gives %s", (_case, draft, firstStep, expected) => {
    // act
    const previous = previousDraft(draft, firstStep);

    // assert
    expect(previous).toEqual(expected);
  });
});

describe("withCurrentData", () => {
  const newerScience = { ...scienceDepartment, shortName: "NEW" };
  const newer = { ...sampleUniversity, departments: [newerScience] };
  const withoutScience = { ...sampleUniversity, departments: [artsDepartment] };

  it.each<[string, ChoiceDraft, University, ChoiceDraft]>([
    ["the first step as it is", { step: "university" }, newer, { step: "university" }],
    ["the newer university", departmentDraft, newer, { step: "department", university: newer }],
    [
      "the newer department",
      courseDraft,
      newer,
      { step: "course", university: newer, department: newerScience },
    ],
    [
      "the old department when it was closed",
      courseDraft,
      withoutScience,
      { step: "course", university: withoutScience, department: scienceDepartment },
    ],
  ])("gives %s", (_case, draft, university, expected) => {
    // act
    const current = withCurrentData(draft, university);

    // assert
    expect(current).toEqual(expected);
  });
});

describe("startState", () => {
  const complete = {
    universityId: sampleUniversity.id,
    departmentId: scienceDepartment.id,
    degreeCourseId: "l-01",
  };

  it.each<[string, Partial<typeof complete>, StartState]>([
    ["the app for a complete choice", {}, { step: "complete" }],
    [
      "the app for a department without courses",
      { departmentId: artsDepartment.id },
      { step: "complete" },
    ],
    ["the department when it was closed", { departmentId: "closed" }, departmentDraft],
    ["the course when it was closed", { degreeCourseId: "l-99" }, courseDraft],
  ])("gives %s", (_case, change, expected) => {
    // act
    const state = startState({ ...complete, ...change }, sampleUniversity, "reached");

    // assert
    expect(state).toEqual(expected);
  });

  it.each<[Connection, StartState["step"]]>([
    ["unknown", "loading"],
    ["unreachable", "unreachable"],
  ])("without data, for a connection that is %s, gives %s", (connection, expected) => {
    // act
    const state = startState(complete, null, connection);

    // assert
    expect(state).toEqual({ step: expected });
  });

  it("gives the first step when no university is chosen", () => {
    // arrange
    const settings = { universityId: null, departmentId: null, degreeCourseId: null };

    // act
    const state = startState(settings, null, "unknown");

    // assert
    expect(state).toEqual({ step: "university" });
  });
});
