import type { ExamResult } from "../../subjects/results";
import type { Texts } from "../../texts";

/** How a result is written, and the name that screen readers say. */
export function resultText(
  result: ExamResult,
  { honours, passed }: Texts["booklet"],
): { label: string; name: string } {
  if (result === "honours") {
    return honours;
  }
  const text = result === "passed" ? passed : String(result);
  return { label: text, name: text };
}
