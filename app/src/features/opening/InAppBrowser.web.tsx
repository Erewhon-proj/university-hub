import type { ReactNode } from "react";
import { Linking } from "react-native";

import type { EntryInfo } from "./entryInfo";

/** A page opened in the in-app browser, with the info of the entry that opened it. */
export type BrowserPage = { url: string; info: EntryInfo | null; serviceId: string | null };

/**
 * Opens a web address in a new tab of the browser. A WebView does not run on the web, and many
 * sites refuse to be shown inside another page. react-native-web opens the address in a new tab.
 */
export function openInBrowser(url: string, _show: (url: string) => void): void {
  void Linking.openURL(url);
}

/** The web build has no in-app browser: every page opens in its own tab. */
export function InAppBrowser(_props: {
  page: BrowserPage | null;
  onClose: () => void;
  appBar?: ReactNode;
  onDismiss?: () => void;
}) {
  return null;
}
