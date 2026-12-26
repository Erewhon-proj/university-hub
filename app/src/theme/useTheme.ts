import { selectTheme, type Theme } from "./themes";
import { useDeviceColorScheme } from "./useDeviceColorScheme";

/** The theme of the app, following the device colour scheme. */
export function useTheme(): Theme {
  return selectTheme(useDeviceColorScheme());
}
