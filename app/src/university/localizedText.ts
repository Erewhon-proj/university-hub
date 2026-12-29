import type { Language } from "../settings/settings";

/** A text of the index: its translations by language code. */
export type LocalizedText = Record<string, string>;

/**
 * The text in the language of the interface, else in English, else in the main language of the
 * university, as the guide of the index says. The index always has the main language.
 */
export function localizedText(
  text: LocalizedText,
  language: Language,
  mainLanguage: string,
): string {
  return text[language] ?? text.en ?? text[mainLanguage];
}
