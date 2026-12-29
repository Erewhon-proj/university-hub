import { DEFAULT_SETTINGS, parseSettings, type Settings } from "../../settings/settings";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/** The key under which the settings are stored, as one JSON object. */
export const SETTINGS_KEY = "hub.settings";

/** Reads the settings from the store. Nothing stored, or nothing readable, gives the defaults. */
export function loadSettings(store: KeyValueStore): Promise<Settings> {
  return loadStoredJson(store, SETTINGS_KEY, parseSettings, DEFAULT_SETTINGS);
}

/** Writes the settings to the store. */
export function saveSettings(store: KeyValueStore, settings: Settings): Promise<void> {
  return saveStoredJson(store, SETTINGS_KEY, settings);
}
