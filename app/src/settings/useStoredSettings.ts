import { useEffect, useState } from "react";

import type { KeyValueStore } from "../lib/storage/keyValueStore";
import { loadSettings } from "../lib/storage/settingsStorage";
import type { Settings } from "./settings";

/** The settings stored on the device, read once at start. `null` until they are read. */
export function useStoredSettings(store: KeyValueStore): Settings | null {
  const [settings, setSettings] = useState<Settings | null>(null);

  useEffect(() => {
    void loadSettings(store).then(setSettings);
  }, [store]);

  return settings;
}
