import { Linking } from "react-native";

/**
 * Opens the first of `urls` that the phone can open, and tells whether one opened. A phone with
 * nothing that handles an address refuses it, so the next one is tried; the promise never fails.
 */
export async function openFirst(urls: readonly string[]): Promise<boolean> {
  for (const url of urls) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      // Nothing on the phone opens this address: try the next one.
    }
  }
  return false;
}
