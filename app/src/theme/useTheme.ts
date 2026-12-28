import { useSettings } from "../settings/SettingsContext";
import { selectTheme, type Theme } from "./themes";
import { useDeviceColorScheme } from "./useDeviceColorScheme";

/** The theme of the app: the one chosen in the settings, or the device's for Automatico. */
export function useTheme(): Theme {
  return selectTheme(useSettings().settings.theme, useDeviceColorScheme());
}
