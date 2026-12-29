import type { Language } from "../settings/settings";
import { localizedText } from "./localizedText";

describe("localizedText", () => {
  it.each<[string, Record<string, string>, Language, string]>([
    [
      "the language of the interface",
      { de: "Physik", it: "Fisica", en: "Physics" },
      "it",
      "Fisica",
    ],
    ["English when that translation is missing", { de: "Physik", en: "Physics" }, "it", "Physics"],
    ["the main language when English is missing too", { de: "Physik" }, "it", "Physik"],
  ])("gives %s", (_case, text, language, expected) => {
    // act
    const shown = localizedText(text, language, "de");

    // assert
    expect(shown).toBe(expected);
  });
});
