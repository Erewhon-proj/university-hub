import type { ReactNode } from "react";

import type { Place } from "../../university/choice";
import type { ChoiceDraft } from "../../university/draft";
import { useUniversity } from "../../university/UniversityContext";
import { PlaceSteps } from "./PlaceSteps";

type ChoiceStepsProps = {
  /** The first step to ask, with the parts of the choice that stay as they are. */
  start: ChoiceDraft;
  /** Called on the back button of the first step. Without it that step has no back button. */
  onBack?: () => void;
  /** Shown under the error when the universities cannot be loaded. */
  errorHelp?: ReactNode;
  /** Called once, when the choice is complete and kept. */
  onDone?: () => void;
};

/**
 * Asks where the student studies, then keeps the choice. Used at the first launch and to change
 * the choice.
 */
export function ChoiceSteps({ start, onBack, errorHelp, onDone }: ChoiceStepsProps) {
  const { university: chosen, choose, changeCourse } = useUniversity();

  function finish({ university, department, course }: Place) {
    const courseId = course?.id ?? null;
    if (start.step === "university") {
      choose(university, department.id, courseId);
    } else {
      changeCourse(department.id, courseId);
    }
    onDone?.();
  }

  return (
    <PlaceSteps
      start={start}
      currentUniversity={chosen}
      onBack={onBack}
      errorHelp={errorHelp}
      onChosen={finish}
    />
  );
}
