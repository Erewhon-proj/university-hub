/** The contacts of an office of the index, as the rows the info sheet shows. */
import type { InfoSheet } from "../../lib/api/universities";
import type { Language } from "../../settings/settings";
import { localizedText } from "../../university/localizedText";

export type ContactKind = "address" | "phone" | "email" | "openingHours" | "website";

export type Contact = {
  kind: ContactKind;
  text: string;
  /** What opens when the row is pressed: the phone, the mail or the browser. `null` for none. */
  url: string | null;
};

/**
 * The contacts of an info sheet, in the order of the screen. What the index does not have gives
 * no row, so the screen never shows an empty one.
 */
export function contactsOf(info: InfoSheet, language: Language, mainLanguage: string): Contact[] {
  const { address, website, studentOffice } = info;
  const contacts: Contact[] = [{ kind: "address", text: address, url: null }];
  for (const phone of studentOffice?.phones ?? []) {
    // Spaces and dashes help people to read a number, but a link must not have them.
    contacts.push({ kind: "phone", text: phone, url: `tel:${phone.replace(/[^+\d]/g, "")}` });
  }
  if (studentOffice?.email) {
    const { email } = studentOffice;
    contacts.push({ kind: "email", text: email, url: `mailto:${email}` });
  }
  if (studentOffice?.openingHours) {
    const hours = localizedText(studentOffice.openingHours, language, mainLanguage);
    contacts.push({ kind: "openingHours", text: hours, url: null });
  }
  // The address of a site is easier to read without its scheme and its final slash.
  const siteName = website.replace(/^https?:\/\//, "").replace(/\/$/, "");
  contacts.push({ kind: "website", text: siteName, url: website });
  return contacts;
}
