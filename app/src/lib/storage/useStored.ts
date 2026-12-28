import { useEffect, useState } from "react";

import type { KeyValueStore } from "./keyValueStore";

/**
 * A value stored on the device, read once at start with `load`. `null` until it is read.
 * Pass a function defined outside the component, so the value is read only once.
 */
export function useStored<T>(
  store: KeyValueStore,
  load: (store: KeyValueStore) => Promise<T>,
): T | null {
  const [value, setValue] = useState<T | null>(null);

  useEffect(() => {
    void load(store).then(setValue);
  }, [store, load]);

  return value;
}
