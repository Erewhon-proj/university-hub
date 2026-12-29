import type { KeyValueStore } from "./keyValueStore";

/**
 * Reads a value stored as JSON under `key` and checks it with `parse`. Nothing stored gives
 * `fallback`.
 */
export async function loadStoredJson<T>(
  store: KeyValueStore,
  key: string,
  parse: (raw: unknown) => T,
  fallback: T,
): Promise<T> {
  try {
    const stored = await store.getItem(key);
    return stored === null ? fallback : parse(JSON.parse(stored));
  } catch {
    // A store that cannot be read, for example a browser that blocks local storage, or a broken
    // stored value must not stop the app: it starts again from the fallback.
    return fallback;
  }
}

/** Writes a value as JSON under `key`. */
export async function saveStoredJson(
  store: KeyValueStore,
  key: string,
  value: unknown,
): Promise<void> {
  await store.setItem(key, JSON.stringify(value));
}
