import type { ReactElement } from "react";

import { NewsProvider } from "../features/news/NewsContext";
import type { FetchFunction } from "../lib/api/dataSource";
import type { University } from "../lib/api/universities";
import type { Settings } from "../settings/settings";
import { neverAnswering } from "./fakeBackend";
import { fakeStore, type FakeStore } from "./fakeStore";
import { sampleUniversity } from "./sampleUniversity";
import { withUniversity } from "./withUniversity";

type Options = {
  /** The chosen university: the sample one, without a backend, unless given. */
  university?: University;
  settings?: Partial<Settings>;
  store?: FakeStore;
  /** The backend of the news; the university's own requests never get an answer. */
  newsFetch?: FetchFunction;
};

/** The sample university with a backend, so its news come from `newsFetch`. */
export const universityWithBackend: University = {
  ...sampleUniversity,
  backend: "http://hub.test",
};

/**
 * Wraps a component in the settings, the chosen university and the news, as the layouts do. It
 * starts from the sample university, its science department and its course.
 */
export function withNews(
  element: ReactElement,
  {
    university = sampleUniversity,
    settings = {},
    store = fakeStore(),
    newsFetch = neverAnswering(),
  }: Options = {},
): ReactElement {
  return withUniversity(
    <NewsProvider store={store} fetchFunction={newsFetch}>
      {element}
    </NewsProvider>,
    { copy: university, settings, store },
  );
}
