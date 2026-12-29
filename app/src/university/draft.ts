/**
 * The steps of a choice that is being made. The draft holds what was chosen so far and is
 * stored only when it is complete, so leaving halfway changes nothing.
 */
import type { Department, University } from "../lib/api/universities";
import type { Settings } from "../settings/settings";
import { chosenDepartment, missingStep, type ChoiceStep } from "./choice";
import type { Connection } from "./connection";

/** The step to show, with the parts of the choice made before it. */
export type ChoiceDraft =
  | { step: "university" }
  | { step: "department"; university: University }
  | { step: "course"; university: University; department: Department };

/** The step before this one, or `null` on the step the choice started from. */
export function previousDraft(draft: ChoiceDraft, firstStep: ChoiceStep): ChoiceDraft | null {
  if (draft.step === firstStep) {
    return null;
  }
  return draft.step === "course"
    ? { step: "department", university: draft.university }
    : { step: "university" };
}

/**
 * The same step with the data the app has now, which may be newer than when the choice started.
 * A department that no longer exists stays as it was: the app asks for it again at the end.
 */
export function withCurrentData(draft: ChoiceDraft, university: University): ChoiceDraft {
  switch (draft.step) {
    case "university":
      return draft;
    case "department":
      return { step: "department", university };
    case "course": {
      const { id } = draft.department;
      const department = university.departments.find((current) => current.id === id);
      return { step: "course", university, department: department ?? draft.department };
    }
  }
}

/**
 * What the app shows when it opens: a choice to make or to complete, `complete` for the app
 * itself, or, for a chosen university with no data on the device, `loading` and `unreachable`.
 */
export type StartState = ChoiceDraft | { step: "loading" | "unreachable" | "complete" };

/** Compares the stored choice with the data, and gives what the app shows. */
export function startState(
  settings: Pick<Settings, "universityId" | "departmentId" | "degreeCourseId">,
  university: University | null,
  connection: Connection,
): StartState {
  if (settings.universityId === null) {
    return { step: "university" };
  }
  if (university === null) {
    return { step: connection === "unreachable" ? "unreachable" : "loading" };
  }
  if (missingStep(university, settings) === null) {
    return { step: "complete" };
  }
  const department = chosenDepartment(university, settings);
  return department === null
    ? { step: "department", university }
    : { step: "course", university, department };
}
