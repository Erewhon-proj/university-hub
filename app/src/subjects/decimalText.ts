import type { Language } from "../settings/settings";

/**
 * Rounds a positive number on its decimal digits. `toFixed` alone rounds the binary value, which
 * can be a little lower than the number: it writes 27.075 as "27.07".
 */
function round(value: number, digits: number): number {
  return Number(`${Math.round(Number(`${value}e${digits}`))}e-${digits}`);
}

/** Writes a positive number with a fixed number of decimals and the separator of the language. */
export function decimalText(value: number, digits: number, language: Language): string {
  const text = round(value, digits).toFixed(digits);
  return language === "it" ? text.replace(".", ",") : text;
}
