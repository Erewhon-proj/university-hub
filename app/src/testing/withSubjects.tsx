import type { ReactElement } from "react";

import type { FetchFunction } from "../lib/api/dataSource";
import type { University } from "../lib/api/universities";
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
  /** The chosen university: the sample one, without a backend, unless given. */
  university?: University;
  settings?: Partial<Settings>;
  store?: FakeStore;
  /** The backend of the university, which never answers unless given. */
  fetchFunction?: FetchFunction;
};

/** Wraps a component in the settings, the university and the subjects, as the root layout does. */
export function withSubjects(
  element: ReactElement,
  { lists = {}, university, settings, store = fakeStore(), fetchFunction }: Options,
): ReactElement {
  return withUniversity(
    <SubjectsProvider initial={lists} store={store}>
      {element}
    </SubjectsProvider>,
    { copy: university, settings, store, fetchFunction },
  );
}
