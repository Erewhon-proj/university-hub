import type { ReactElement } from "react";

import type { FetchFunction } from "../lib/api/dataSource";
import type { University } from "../lib/api/universities";
import type { Settings } from "../settings/settings";
import { UniversityProvider } from "../university/UniversityContext";
import { neverAnswering } from "./fakeBackend";
import { fakeStore, type FakeStore } from "./fakeStore";
import { sampleCourse, sampleUniversity, scienceDepartment } from "./sampleUniversity";
import { withSettings } from "./withSettings";

type Options = {
  /** The copy on the device at start. */
  copy?: University | null;
  /** Changes to the settings, which start from the sample choice, in Italian. */
  settings?: Partial<Settings>;
  store?: FakeStore;
  fetchFunction?: FetchFunction;
};

/**
 * Wraps a component in the settings and the chosen university, as the root layout does. It starts
 * from the sample university, its science department and its course, on a backend that never
 * answers.
 */
export function withUniversity(
  element: ReactElement,
  {
    copy = sampleUniversity,
    settings = {},
    store = fakeStore(),
    fetchFunction = neverAnswering(),
  }: Options = {},
): ReactElement {
  return withSettings(
    <UniversityProvider initial={copy} store={store} fetchFunction={fetchFunction}>
      {element}
    </UniversityProvider>,
    {
      universityId: sampleUniversity.id,
      departmentId: scienceDepartment.id,
      degreeCourseId: sampleCourse.id,
      ...settings,
    },
    store,
  );
}
