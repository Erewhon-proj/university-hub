import { useEffect, useState } from "react";

import type { KeyValueStore } from "./keyValueStore";

/**
 * A value stored on the device, read once at start with `load`. `undefined` until it is read, so
 * `null` can be a value that was read: nothing stored.
 * Pass a function defined outside the component, so the value is read only once.
 */
export function useStored<T>(
  store: KeyValueStore,
  load: (store: KeyValueStore) => Promise<T>,
): T | undefined {
  const [value, setValue] = useState<T>();

  useEffect(() => {
    void load(store).then(setValue);
  }, [store, load]);

  return value;
}
