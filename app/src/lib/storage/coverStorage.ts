import { DEFAULT_COVER, parseCover, type CoverState } from "../../cover/cover";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/**
 * The key of the cover, apart from the settings: the own image is large, and it is not written
 * again at every change of theme or language.
 */
export const COVER_KEY = "hub.cover";

/** Reads the cover from the store. Nothing stored, or nothing readable, gives the default. */
export function loadCover(store: KeyValueStore): Promise<CoverState> {
  return loadStoredJson(store, COVER_KEY, parseCover, DEFAULT_COVER);
}

/** Writes the cover to the store. */
export function saveCover(store: KeyValueStore, cover: CoverState): Promise<void> {
  return saveStoredJson(store, COVER_KEY, cover);
}
