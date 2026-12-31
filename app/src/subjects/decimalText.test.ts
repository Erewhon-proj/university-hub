import type { Language } from "../settings/settings";
import { decimalText } from "./decimalText";

describe("decimalText", () => {
  it.each<{ value: number; digits: number; language: Language; expected: string }>([
    { value: 27.6, digits: 2, language: "it", expected: "27,60" },
    { value: 27.6, digits: 2, language: "en", expected: "27.60" },
    { value: 1083 / 40, digits: 2, language: "it", expected: "27,08" },
    { value: 80 / 3, digits: 2, language: "it", expected: "26,67" },
    { value: 101.2, digits: 1, language: "it", expected: "101,2" },
    { value: 110, digits: 1, language: "en", expected: "110.0" },
  ])("writes $value as $expected", ({ value, digits, language, expected }) => {
    // act
    const text = decimalText(value, digits, language);

    // assert
    expect(text).toBe(expected);
  });
});
