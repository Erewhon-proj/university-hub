/** The results of the exams and the numbers that the booklet calculates from them. */
import type { ChosenSubject } from "./chosenSubjects";

export const MIN_GRADE = 18;
export const MAX_GRADE = 30;

/**
 * How an exam ended: a grade, 30 with honours, or passed without a grade, as some language exams.
 */
export type ExamResult = number | "honours" | "passed";

const GRADES = Array.from({ length: MAX_GRADE - MIN_GRADE + 1 }, (_, index) => MIN_GRADE + index);

/** Every possible result, in the order in which the student finds them. */
export const EXAM_RESULTS: readonly ExamResult[] = [...GRADES, "honours", "passed"];

export function isExamResult(value: unknown): value is ExamResult {
  return EXAM_RESULTS.some((result) => result === value);
}

export type BookletNumbers = {
  /** The average of the grades weighted by credits, or `null` when no credits have a grade. */
  average: number | null;
  /** The average out of 110, without the bonus points of the course, or `null` as above. */
  graduationBase: number | null;
  /** The credits of every passed exam, with or without a grade. */
  passedCredits: number;
};

/** The grade that counts in the average, or `null` when the result has none. */
function gradeOf(result: ExamResult | null): number | null {
  if (result === "honours") {
    return MAX_GRADE;
  }
  return result === "passed" ? null : result;
}

/** Calculates the numbers of the booklet from the subjects of one course. */
export function summarize(
  subjects: readonly Pick<ChosenSubject, "credits" | "result">[],
): BookletNumbers {
  let points = 0;
  let gradedCredits = 0;
  let passedCredits = 0;
  for (const { credits, result } of subjects) {
    const grade = gradeOf(result);
    if (grade !== null) {
      points += grade * credits;
      gradedCredits += credits;
    }
    if (result !== null) {
      passedCredits += credits;
    }
  }
  if (gradedCredits === 0) {
    return { average: null, graduationBase: null, passedCredits };
  }
  return {
    average: points / gradedCredits,
    // From the whole numbers, not from the average, so no rounding error adds up.
    graduationBase: (points * 110) / (gradedCredits * MAX_GRADE),
    passedCredits,
  };
}
