/**
 * Opens the app of a service on iOS and on the web. iOS starts another app only from an address it
 * declares, which the catalogue does not know, so its App Store page opens, where "Open" starts it.
 * Android starts it directly, in `openApp.android.ts`.
 */
import { Platform } from "react-native";

import { openFirst } from "./openAddress";
import { appFallbacks, type StoreApp } from "./opening";

/** Opens the app, or else its page in the store, or else `site`. Tells whether one opened. */
export function openApp(app: StoreApp, site: string): Promise<boolean> {
  return openFirst(appFallbacks(app, site, Platform.OS));
}
