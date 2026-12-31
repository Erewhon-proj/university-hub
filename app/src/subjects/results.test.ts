import { isExamResult, summarize, type ExamResult } from "./results";

function exam(result: ExamResult | null, credits: number) {
  return { result, credits };
}

describe("summarize", () => {
  it.each([
    {
      name: "weights each grade by its credits",
      subjects: [exam(30, 9), exam(24, 6)],
      expected: { average: 27.6, graduationBase: 101.2, passedCredits: 15 },
    },
    {
      name: "counts honours as 30",
      subjects: [exam("honours", 9), exam(24, 6)],
      expected: { average: 27.6, graduationBase: 101.2, passedCredits: 15 },
    },
    {
      name: "counts an exam without a grade only in the credits",
      subjects: [exam(30, 9), exam(24, 6), exam("passed", 3)],
      expected: { average: 27.6, graduationBase: 101.2, passedCredits: 18 },
    },
    {
      name: "ignores an exam still to be taken",
      subjects: [exam(18, 6), exam(null, 12)],
      expected: { average: 18, graduationBase: 66, passedCredits: 6 },
    },
    {
      name: "gives 110 to the highest average",
      subjects: [exam(30, 6), exam("honours", 12)],
      expected: { average: 30, graduationBase: 110, passedCredits: 18 },
    },
    {
      name: "has no average without subjects",
      subjects: [],
      expected: { average: null, graduationBase: null, passedCredits: 0 },
    },
    {
      name: "has no average with only exams without a grade",
      subjects: [exam("passed", 3), exam(null, 9)],
      expected: { average: null, graduationBase: null, passedCredits: 3 },
    },
    {
      name: "has no average when the graded subjects have no credits",
      subjects: [exam(28, 0)],
      expected: { average: null, graduationBase: null, passedCredits: 0 },
    },
  ])("$name", ({ subjects, expected }) => {
    // act
    const numbers = summarize(subjects);

    // assert
    expect(numbers).toEqual(expected);
  });
});

describe("isExamResult", () => {
  it.each([
    { value: 17, expected: false },
    { value: 18, expected: true },
    { value: 30, expected: true },
    { value: 31, expected: false },
    { value: 27.5, expected: false },
    { value: "27", expected: false },
    { value: "honours", expected: true },
    { value: "passed", expected: true },
    { value: null, expected: false },
  ])("answers $expected for $value", ({ value, expected }) => {
    // act
    const accepted = isExamResult(value);

    // assert
    expect(accepted).toBe(expected);
  });
});
