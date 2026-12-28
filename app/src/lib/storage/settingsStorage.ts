import { DEFAULT_SETTINGS, parseSettings, type Settings } from "../../settings/settings";
import type { KeyValueStore } from "./keyValueStore";

/** The key under which the settings are stored, as one JSON object. */
export const SETTINGS_KEY = "hub.settings";

/** Reads the settings from the store. Nothing stored gives the defaults. */
export async function loadSettings(store: KeyValueStore): Promise<Settings> {
  try {
    const stored = await store.getItem(SETTINGS_KEY);
    return stored === null ? DEFAULT_SETTINGS : parseSettings(JSON.parse(stored));
  } catch {
    // A store that cannot be read, for example a browser that blocks local storage, or a broken
    // stored value must not stop the app: it starts again from the defaults.
    return DEFAULT_SETTINGS;
  }
}

/** Writes the settings to the store. */
export async function saveSettings(store: KeyValueStore, settings: Settings): Promise<void> {
  await store.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
