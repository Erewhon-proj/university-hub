/**
 * The settings of the app, kept on the device: what they are, their defaults, and how stored
 * data is read back.
 */

/** The theme choices: "automatic" follows the device, the others are fixed. */
export const THEME_CHOICES = ["automatic", "mattina", "notte"] as const;

/** The languages of the interface. */
export const LANGUAGES = ["it", "en"] as const;

/** The mock access levels. Nothing is sent anywhere: a real login needs an agreement. */
export const ACCESS_LEVELS = ["guest", "verified", "official"] as const;

export type ThemeChoice = (typeof THEME_CHOICES)[number];
export type Language = (typeof LANGUAGES)[number];
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export type Settings = {
  theme: ThemeChoice;
  /** `null` until the user chooses: the app then follows the device language. */
  language: Language | null;
  /** The chosen university, as its id in the index. `null` until one is chosen. */
  universityId: string | null;
  /** The chosen department, as its id in the university. */
  departmentId: string | null;
  /** The chosen degree course, as its id in the department. `null` also when it has none. */
  degreeCourseId: string | null;
  accessLevel: AccessLevel;
  /**
   * The backend address the user wrote, already normalized. `null` until one is written: the
   * app then uses the default of its build, which is never stored, so a new version of the app
   * can change it. Read it through `backendAddress` in `backendAddress.ts`.
   */
  backendAddress: string | null;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "automatic",
  language: null,
  universityId: null,
  departmentId: null,
  degreeCourseId: null,
  accessLevel: "guest",
  backendAddress: null,
};

function isThemeChoice(value: unknown): value is ThemeChoice {
  return THEME_CHOICES.some((choice) => choice === value);
}

function isLanguage(value: unknown): value is Language {
  return LANGUAGES.some((language) => language === value);
}

function isAccessLevel(value: unknown): value is AccessLevel {
  return ACCESS_LEVELS.some((level) => level === value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/**
 * Reads settings from stored data. Each field is checked on its own: a field that is missing,
 * of the wrong type or unknown (for example a theme removed in a later version) takes its
 * default, so stored data can never stop the app.
 */
export function parseSettings(raw: unknown): Settings {
  if (typeof raw !== "object" || raw === null) {
    return DEFAULT_SETTINGS;
  }
  const stored = raw as Record<string, unknown>;
  return {
    theme: isThemeChoice(stored.theme) ? stored.theme : DEFAULT_SETTINGS.theme,
    language: isLanguage(stored.language) ? stored.language : DEFAULT_SETTINGS.language,
    universityId: isNonEmptyString(stored.universityId)
      ? stored.universityId
      : DEFAULT_SETTINGS.universityId,
    departmentId: isNonEmptyString(stored.departmentId)
      ? stored.departmentId
      : DEFAULT_SETTINGS.departmentId,
    degreeCourseId: isNonEmptyString(stored.degreeCourseId)
      ? stored.degreeCourseId
      : DEFAULT_SETTINGS.degreeCourseId,
    accessLevel: isAccessLevel(stored.accessLevel)
      ? stored.accessLevel
      : DEFAULT_SETTINGS.accessLevel,
    backendAddress: isNonEmptyString(stored.backendAddress)
      ? stored.backendAddress
      : DEFAULT_SETTINGS.backendAddress,
  };
}

/** The language for a device language code: Italian for Italian, English for anything else. */
export function deviceLanguage(languageCode: string | null): Language {
  return languageCode === "it" ? "it" : "en";
}

/** The language of the interface: the one chosen, or else the device's. */
export function resolveLanguage(settings: Settings, deviceCode: string | null): Language {
  return settings.language ?? deviceLanguage(deviceCode);
}

/** The tag beside a level in the access sheet, as a key of its texts, or `null` for none. */
export type LevelTag = "current" | "notActive" | null;

/**
 * The official level is never active in this mock; any other level is tagged when it is the
 * user's.
 */
export function levelTag(level: AccessLevel, userLevel: AccessLevel): LevelTag {
  if (level === "official") {
    return "notActive";
  }
  return level === userLevel ? "current" : null;
}
