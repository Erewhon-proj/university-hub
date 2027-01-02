import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/** The ids of the services the user starred. */
export const FAVOURITES_KEY = "hub.favouriteServices";
/** The ids of the links of Channels and links the user starred. */
export const FAVOURITE_CHANNELS_KEY = "hub.favouriteChannels";
/** How Services shows its entries. */
export const SERVICE_VIEW_KEY = "hub.serviceView";
/** The places of the bottom bar, in order. */
export const BAR_KEY = "hub.bar";

export type ServiceView = "list" | "grid";

export const DEFAULT_SERVICE_VIEW: ServiceView = "list";

function isStringList(raw: unknown): raw is string[] {
  return Array.isArray(raw) && raw.every((item) => typeof item === "string");
}

/** Reads stored favourites: a list of ids, anything else is none. */
export function parseFavourites(raw: unknown): string[] {
  return isStringList(raw) ? raw : [];
}

/** Reads a stored view: "list" or "grid", anything else is the default. */
export function parseServiceView(raw: unknown): ServiceView {
  return raw === "list" || raw === "grid" ? raw : DEFAULT_SERVICE_VIEW;
}

/** Reads a stored bar: a list of place ids, or `null` when it was never edited or is broken. */
export function parseBar(raw: unknown): string[] | null {
  return isStringList(raw) ? raw : null;
}

export function loadFavourites(store: KeyValueStore): Promise<string[]> {
  return loadStoredJson(store, FAVOURITES_KEY, parseFavourites, []);
}

export function saveFavourites(store: KeyValueStore, favourites: readonly string[]): Promise<void> {
  return saveStoredJson(store, FAVOURITES_KEY, favourites);
}

export function loadFavouriteChannels(store: KeyValueStore): Promise<string[]> {
  return loadStoredJson(store, FAVOURITE_CHANNELS_KEY, parseFavourites, []);
}

export function saveFavouriteChannels(
  store: KeyValueStore,
  favourites: readonly string[],
): Promise<void> {
  return saveStoredJson(store, FAVOURITE_CHANNELS_KEY, favourites);
}

export function loadServiceView(store: KeyValueStore): Promise<ServiceView> {
  return loadStoredJson(store, SERVICE_VIEW_KEY, parseServiceView, DEFAULT_SERVICE_VIEW);
}

export function saveServiceView(store: KeyValueStore, view: ServiceView): Promise<void> {
  return saveStoredJson(store, SERVICE_VIEW_KEY, view);
}

export function loadBar(store: KeyValueStore): Promise<string[] | null> {
  return loadStoredJson(store, BAR_KEY, parseBar, null);
}

export function saveBar(store: KeyValueStore, bar: readonly string[]): Promise<void> {
  return saveStoredJson(store, BAR_KEY, bar);
}

/** Everything Services keeps on the device, read once at start. */
export type StoredCatalogue = {
  favourites: string[];
  favouriteChannels: string[];
  view: ServiceView;
  bar: string[] | null;
};

export async function loadStoredCatalogue(store: KeyValueStore): Promise<StoredCatalogue> {
  const [favourites, favouriteChannels, view, bar] = await Promise.all([
    loadFavourites(store),
    loadFavouriteChannels(store),
    loadServiceView(store),
    loadBar(store),
  ]);
  return { favourites, favouriteChannels, view, bar };
}
