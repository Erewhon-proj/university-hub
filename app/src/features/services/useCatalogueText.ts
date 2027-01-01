import type { LocalizedText } from "../../university/localizedText";
import { localizedText } from "../../university/localizedText";
import { useSettings } from "../../settings/SettingsContext";
import { useUniversity } from "../../university/UniversityContext";

/**
 * Reads a text of the catalogue in the language of the interface. The catalogue always gives
 * Italian and English, so the main language of the university is only a last resort.
 */
export function useCatalogueText(): (text: LocalizedText) => string {
  const { language } = useSettings();
  const { university } = useUniversity();
  const mainLanguage = university?.language ?? "it";
  return (text) => localizedText(text, language, mainLanguage);
}
