import { missingCredits, totalCredits } from "./degreeCredits";

describe("totalCredits", () => {
  it.each([
    { level: "bachelor" as const, expected: 180 },
    { level: "master" as const, expected: 120 },
  ])("gives $expected credits to a $level", ({ level, expected }) => {
    // act
    const total = totalCredits(level);

    // assert
    expect(total).toBe(expected);
  });
});

describe("missingCredits", () => {
  it.each([
    { name: "nothing is passed", passed: 0, expected: 180 },
    { name: "one is left", passed: 179, expected: 1 },
    { name: "the total is reached", passed: 180, expected: 0 },
    { name: "the total is exceeded", passed: 186, expected: 0 },
  ])("gives $expected when $name", ({ passed, expected }) => {
    // arrange
    const total = 180;

    // act
    const missing = missingCredits(passed, total);

    // assert
    expect(missing).toBe(expected);
  });
});
