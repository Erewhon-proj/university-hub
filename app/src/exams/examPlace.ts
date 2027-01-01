/** A degree course whose exam dates are shown. */
export type ExamPlace = { universityId: string; courseId: string };

/** A text that names one course. The ids never hold a "/", so two courses never share it. */
export function examPlaceKey({ universityId, courseId }: ExamPlace): string {
  return `${universityId}/${courseId}`;
}
