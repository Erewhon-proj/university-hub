import type { ReactElement } from "react";

import type { Settings } from "../settings/settings";
import type { SubjectLists } from "../subjects/chosenSubjects";
import { SubjectsProvider } from "../subjects/SubjectsContext";
import { fakeStore, type FakeStore } from "./fakeStore";
import { withUniversity } from "./withUniversity";

/** The key of the list of the sample course, the one chosen at start. */
export const SAMPLE_KEY = "example/science/l-01";

type Options = {
  /** The chosen subjects on the device at start. */
  lists?: SubjectLists;
  settings?: Partial<Settings>;
  store?: FakeStore;
};

/** Wraps a component in the settings, the university and the subjects, as the root layout does. */
export function withSubjects(
  element: ReactElement,
  { lists = {}, settings, store = fakeStore() }: Options = {},
): ReactElement {
  return withUniversity(
    <SubjectsProvider initial={lists} store={store}>
      {element}
    </SubjectsProvider>,
    { settings, store },
  );
}
