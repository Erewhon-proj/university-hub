import { getLocales } from "expo-localization";
import { createContext, use, useState, type ReactNode } from "react";

import type { KeyValueStore } from "../lib/storage/keyValueStore";
import { saveSettings } from "../lib/storage/settingsStorage";
import { DEFAULT_SETTINGS, resolveLanguage, type Language, type Settings } from "./settings";

type SettingsContextValue = {
  settings: Settings;
  /** The language of the interface: the chosen one, or else the device's. */
  language: Language;
  /** Changes some settings: the app shows them at once, and they are stored on the device. */
  updateSettings: (change: Partial<Settings>) => void;
};

// Without a provider, as in the tests of single components, the app uses the defaults in
// Italian and changes are ignored.
const SettingsContext = createContext<SettingsContextValue>({
  settings: DEFAULT_SETTINGS,
  language: "it",
  updateSettings: () => {},
});

type SettingsProviderProps = {
  /** The settings read from the store at start. */
  initial: Settings;
  store: KeyValueStore;
  children: ReactNode;
};

/** Shares the settings with every screen and stores each change. */
export function SettingsProvider({ initial, store, children }: SettingsProviderProps) {
  const [settings, setSettings] = useState(initial);
  const language = resolveLanguage(settings, getLocales()[0].languageCode);

  function updateSettings(change: Partial<Settings>) {
    const next = { ...settings, ...change };
    setSettings(next);
    // A failed save is not shown: the choice still applies until the app is closed.
    saveSettings(store, next).catch(() => {});
  }

  return (
    <SettingsContext value={{ settings, language, updateSettings }}>{children}</SettingsContext>
  );
}

/** The settings of the app and the function that changes them. */
export function useSettings(): SettingsContextValue {
  return use(SettingsContext);
}
