/** The credits that a degree asks for, and how many a student still has to earn. */
import type { DegreeCourse } from "../lib/api/universities";

/** The credits of the whole degree, as Italian universities set them for each level. */
const CREDITS_OF_LEVEL: Record<DegreeCourse["level"], number> = { bachelor: 180, master: 120 };

export function totalCredits(level: DegreeCourse["level"]): number {
  return CREDITS_OF_LEVEL[level];
}

/** The credits still to earn. None when the student has passed more than the degree asks for. */
export function missingCredits(passed: number, total: number): number {
  return Math.max(0, total - passed);
}
