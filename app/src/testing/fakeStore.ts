import type { KeyValueStore } from "../lib/storage/keyValueStore";

/** A store kept in memory, in place of the device storage, so no test touches real storage. */
export type FakeStore = KeyValueStore & {
  /** What the store holds, so a test can read what was written. */
  saved: Map<string, string>;
};

/** A store that starts with `initial`, for example a raw stored value to read back. */
export function fakeStore(initial: Record<string, string> = {}): FakeStore {
  const saved = new Map(Object.entries(initial));
  return {
    saved,
    getItem: async (key) => saved.get(key) ?? null,
    setItem: async (key, value) => {
      saved.set(key, value);
    },
  };
}
