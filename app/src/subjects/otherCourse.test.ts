import type { DegreeCourse, Department, University } from "../lib/api/universities";
import {
  artsDepartment,
  sampleCourse,
  sampleOrigin,
  sampleUniversity,
  scienceDepartment,
} from "../testing/sampleUniversity";
import { catalogueOf, firstQuestion, type FoundCatalogue } from "./otherCourse";

const withBackend: University = { ...sampleUniversity, backend: "http://hub.test" };
const ownKey = "example/science/l-01";
const masterKey = "example/science/lm-01";

describe("firstQuestion", () => {
  it.each([
    {
      name: "the course in a department with courses",
      department: scienceDepartment,
      expected: { step: "course", university: withBackend, department: scienceDepartment },
    },
    {
      name: "the department in one without courses",
      department: artsDepartment,
      expected: { step: "department", university: withBackend },
    },
  ])("asks for $name", ({ department, expected }) => {
    // act
    const question = firstQuestion(withBackend, department);

    // assert
    expect(question).toEqual(expected);
  });
});

describe("catalogueOf", () => {
  type Example = {
    name: string;
    university: University;
    department: Department;
    course: DegreeCourse | null;
    key: string;
    expected: FoundCatalogue;
  };

  it.each<Example>([
    {
      name: "the origin of another course, without its website",
      university: withBackend,
      department: scienceDepartment,
      course: sampleCourse,
      key: masterKey,
      expected: { kind: "other", origin: sampleOrigin },
    },
    {
      name: "the own catalogue for the own course",
      university: withBackend,
      department: scienceDepartment,
      course: sampleCourse,
      key: ownKey,
      expected: { kind: "own" },
    },
    {
      name: "the own catalogue also in a university without a backend",
      university: sampleUniversity,
      department: scienceDepartment,
      course: sampleCourse,
      key: ownKey,
      expected: { kind: "own" },
    },
    {
      name: "nothing in a university without a backend",
      university: sampleUniversity,
      department: scienceDepartment,
      course: sampleCourse,
      key: masterKey,
      expected: { kind: "none" },
    },
    {
      name: "nothing in another university, even with a backend",
      university: { ...withBackend, id: "other" },
      department: scienceDepartment,
      course: sampleCourse,
      key: ownKey,
      expected: { kind: "none" },
    },
    {
      name: "nothing in a department without courses",
      university: withBackend,
      department: artsDepartment,
      course: null,
      key: ownKey,
      expected: { kind: "none" },
    },
  ])("gives $name", ({ university, department, course, key, expected }) => {
    // arrange
    const own = { universityId: sampleUniversity.id, key };

    // act
    const found = catalogueOf({ university, department, course }, own);

    // assert
    expect(found).toEqual(expected);
  });
});
