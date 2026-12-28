import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * A place that keeps text values by key. The app code depends on this type, so tests can pass
 * a fake store instead of the device storage.
 */
export type KeyValueStore = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

/**
 * The storage of the device. This file is the only one that imports AsyncStorage, which keeps
 * data in the app's own storage on Android and iOS and in `localStorage` on web.
 */
export const deviceStore: KeyValueStore = AsyncStorage;
