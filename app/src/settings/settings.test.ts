import {
  DEFAULT_SETTINGS,
  deviceLanguage,
  levelTag,
  parseSettings,
  resolveLanguage,
} from "./settings";

describe("deviceLanguage", () => {
  it.each([
    ["it", "it"],
    ["en", "en"],
    ["fr", "en"],
    [null, "en"],
  ] as const)("gives %s → %s", (languageCode, expected) => {
    // act
    const language = deviceLanguage(languageCode);

    // assert
    expect(language).toBe(expected);
  });
});

describe("resolveLanguage", () => {
  it.each([
    ["the chosen language", "en", "it", "en"],
    ["the device language when none is chosen", null, "it", "it"],
  ] as const)("gives %s", (_case, chosen, deviceCode, expected) => {
    // arrange
    const settings = { ...DEFAULT_SETTINGS, language: chosen };

    // act
    const language = resolveLanguage(settings, deviceCode);

    // assert
    expect(language).toBe(expected);
  });
});

describe("parseSettings", () => {
  it.each([
    ["null", null],
    ["a text", "notte"],
    ["a number", 42],
  ])("gives the defaults for %s", (_case, raw) => {
    // act
    const settings = parseSettings(raw);

    // assert
    expect(settings).toEqual(DEFAULT_SETTINGS);
  });
});

describe("levelTag", () => {
  it.each([
    ["the user's level as current", "verified", "verified", "current"],
    ["no tag for a level that is not the user's", "guest", "verified", null],
    ["the official level as not active", "official", "guest", "notActive"],
    [
      "the official level as not active even when it is the user's",
      "official",
      "official",
      "notActive",
    ],
  ] as const)("tags %s", (_case, level, userLevel, expected) => {
    // act
    const tag = levelTag(level, userLevel);

    // assert
    expect(tag).toBe(expected);
  });
});
