/** A text in lower case and without accents, so "Università" and "universita" match in a search. */
export function normalized(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
