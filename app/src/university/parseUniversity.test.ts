import {
  artsDepartment,
  sampleCourse,
  sampleUniversity,
  scienceDepartment,
} from "../testing/sampleUniversity";
import { parseUniversity } from "./parseUniversity";

const { studentOffice } = scienceDepartment.info;

/** The sample university with one department, changed by `change`. */
function withDepartment(change: object): object {
  return { ...sampleUniversity, departments: [{ ...scienceDepartment, ...change }] };
}

/** The sample university with one student office, changed by `change`. */
function withOffice(change: object): object {
  const office = { ...studentOffice, ...change };
  return withDepartment({ info: { ...scienceDepartment.info, studentOffice: office } });
}

/** The sample university with one course, changed by `change`. */
function withCourse(change: object): object {
  return withDepartment({ degreeCourses: [{ ...sampleCourse, ...change }] });
}

describe("parseUniversity", () => {
  it.each([
    ["with every contact and without any", sampleUniversity],
    ["without departments", { ...sampleUniversity, departments: [] }],
    ["with its own backend", { ...sampleUniversity, backend: "http://hub.test/" }],
    ["with an office without opening hours", withOffice({ openingHours: null })],
  ])("gives back a university %s", (_case, university) => {
    // arrange
    const stored: unknown = JSON.parse(JSON.stringify(university));

    // act
    const parsed = parseUniversity(stored);

    // assert
    expect(parsed).toEqual(university);
  });

  it.each([
    ["nothing", null],
    ["a text", "example"],
    ["a list", [sampleUniversity]],
    ["no language", { ...sampleUniversity, language: undefined }],
    ["no id", { ...sampleUniversity, id: undefined }],
    ["a name that is only a text", { ...sampleUniversity, name: "Esempio" }],
    ["a name without the main language", { ...sampleUniversity, name: { en: "Example" } }],
    ["a name with a number", { ...sampleUniversity, name: { it: 1 } }],
    ["no accent", { ...sampleUniversity, accent: null }],
    ["a backend that is a number", { ...sampleUniversity, backend: 8000 }],
    ["no info sheet", { ...sampleUniversity, info: undefined }],
    ["departments that are not a list", { ...sampleUniversity, departments: {} }],
    ["one broken department", { ...sampleUniversity, departments: [artsDepartment, null] }],
    ["a department without an address", withDepartment({ info: { website: "https://a.test" } })],
    ["a department without a list of courses", withDepartment({ degreeCourses: undefined })],
    ["a course with an unknown level", withCourse({ level: "doctorate" })],
    ["a course without a name", withCourse({ name: undefined })],
    ["an office with a phone that is a number", withOffice({ phones: [1] })],
    ["an office without the e-mail field", withOffice({ email: undefined })],
    ["opening hours that are a text", withOffice({ openingHours: "9-12" })],
  ])("gives null for %s", (_case, raw) => {
    // act
    const parsed = parseUniversity(raw);

    // assert
    expect(parsed).toBeNull();
  });
});
