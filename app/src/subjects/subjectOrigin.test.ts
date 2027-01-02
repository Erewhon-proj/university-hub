import { sampleOrigin } from "../testing/sampleUniversity";
import { parseOrigin, parseOriginText } from "./subjectOrigin";

const { course } = sampleOrigin;

describe("parseOrigin", () => {
  it.each(["bachelor", "master"] as const)("reads back the origin of a %s course", (level) => {
    // arrange
    const origin = { ...sampleOrigin, course: { ...course, level } };

    // act
    const read = parseOrigin(JSON.parse(JSON.stringify(origin)));

    // assert
    expect(read).toEqual(origin);
  });

  it.each([
    { name: "another type", raw: "example" },
    { name: "no university", raw: { ...sampleOrigin, universityId: undefined } },
    { name: "no department", raw: { ...sampleOrigin, departmentId: undefined } },
    { name: "no main language", raw: { ...sampleOrigin, mainLanguage: undefined } },
    { name: "no course", raw: { ...sampleOrigin, course: null } },
    { name: "a course without an id", raw: { ...sampleOrigin, course: { ...course, id: 1 } } },
    {
      name: "a course without a name in the main language",
      raw: { ...sampleOrigin, course: { ...course, name: { en: "Astronomy" } } },
    },
    {
      name: "a course of an unknown level",
      raw: { ...sampleOrigin, course: { ...course, level: "doctorate" } },
    },
  ])("gives nothing for $name", ({ raw }) => {
    // act
    const read = parseOrigin(raw);

    // assert
    expect(read).toBeNull();
  });
});

describe("parseOriginText", () => {
  it.each([
    { name: "the origin", text: JSON.stringify(sampleOrigin), expected: sampleOrigin },
    { name: "nothing for a text that is not JSON", text: "{", expected: null },
    { name: "nothing for an empty text", text: "", expected: null },
    { name: "nothing for JSON of something else", text: "[]", expected: null },
  ])("gives $name", ({ text, expected }) => {
    // act
    const read = parseOriginText(text);

    // assert
    expect(read).toEqual(expected);
  });
});
