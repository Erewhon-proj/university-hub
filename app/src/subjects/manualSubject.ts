/** The rules of the form that adds a subject by hand. */
import type { Semester } from "../lib/api/subjects";
import type { ManualSubject } from "./chosenSubjects";

export const MIN_CREDITS = 1;
export const MAX_CREDITS = 30;

/** The years the form offers: the longest degree courses last six. */
export const COURSE_YEARS = [1, 2, 3, 4, 5, 6];

/** What the form holds: the two texts as they were written, and the two optional choices. */
export type ManualFields = {
  name: string;
  credits: string;
  year: number | null;
  semester: Semester | null;
};

/** The fields that can be wrong. The other two are chosen from a list. */
export type WrongField = "name" | "credits";

export type ManualResult =
  { valid: true; subject: ManualSubject } | { valid: false; wrong: WrongField[] };

/** The credits written in the form, or `null` when they are not a whole number in the limits. */
function readCredits(text: string): number | null {
  const written = text.trim();
  if (!/^\d+$/.test(written)) {
    return null;
  }
  const credits = Number(written);
  return credits >= MIN_CREDITS && credits <= MAX_CREDITS ? credits : null;
}

/** Turns the form into a subject, or names every wrong field together. */
export function readManualSubject({ name, credits, year, semester }: ManualFields): ManualResult {
  const writtenName = name.trim();
  const readableCredits = readCredits(credits);
  if (writtenName === "" || readableCredits === null) {
    const wrong: WrongField[] = [];
    if (writtenName === "") {
      wrong.push("name");
    }
    if (readableCredits === null) {
      wrong.push("credits");
    }
    return { valid: false, wrong };
  }
  return {
    valid: true,
    subject: {
      name: writtenName,
      credits: readableCredits,
      years: year === null ? [] : [year],
      semester,
    },
  };
}
