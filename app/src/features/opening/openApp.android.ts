/**
 * Opens the app of a service on Android, which starts an installed app from its package name. The
 * intent launcher exists only on Android, so only this file imports it; iOS and the web load
 * `openApp.ts`.
 */
import { openApplication } from "expo-intent-launcher";

import { openFirst } from "./openAddress";
import { appFallbacks, type StoreApp } from "./opening";

/** Opens the app, or else its page in the store, or else `site`. Tells whether one opened. */
export function openApp(app: StoreApp, site: string): Promise<boolean> {
  if (app.android !== null) {
    try {
      // Throws when the app is not installed.
      openApplication(app.android);
      return Promise.resolve(true);
    } catch {
      // Not installed: its page in the Play Store lets the user install it.
    }
  }
  return openFirst(appFallbacks(app, site, "android"));
}
