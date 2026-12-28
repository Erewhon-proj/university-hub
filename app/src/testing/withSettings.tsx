import type { ReactElement } from "react";

import { DEFAULT_SETTINGS, type Settings } from "../settings/settings";
import { SettingsProvider } from "../settings/SettingsContext";
import { fakeStore, type FakeStore } from "./fakeStore";

/**
 * Wraps a component in the settings of the app, kept in a fake store, as the root layout does.
 * The settings start from the defaults in Italian, changed by `settings`.
 */
export function withSettings(
  element: ReactElement,
  settings: Partial<Settings> = {},
  store: FakeStore = fakeStore(),
): ReactElement {
  return (
    <SettingsProvider initial={{ ...DEFAULT_SETTINGS, language: "it", ...settings }} store={store}>
      {element}
    </SettingsProvider>
  );
}
