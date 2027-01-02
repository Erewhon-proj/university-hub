import { setStringAsync } from "expo-clipboard";

/**
 * Copies text to the clipboard of the phone, and tells whether it worked. This file is the only
 * one that imports the clipboard. A refused copy, as in a browser that does not allow it, is a
 * `false`, never an error.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    return await setStringAsync(text);
  } catch {
    return false;
  }
}
