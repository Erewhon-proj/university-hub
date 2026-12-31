import type { ReactElement } from "react";

import { CatalogueProvider } from "../features/services/CatalogueContext";
import type { FetchFunction } from "../lib/api/dataSource";
import type { University } from "../lib/api/universities";
import type { StoredCatalogue } from "../lib/storage/catalogueStorage";
import type { Settings } from "../settings/settings";
import { neverAnswering } from "./fakeBackend";
import { fakeStore, type FakeStore } from "./fakeStore";
import { sampleUniversity } from "./sampleUniversity";
import { withUniversity } from "./withUniversity";

type Options = {
  /** The university on the device. The sample one has no backend, so its catalogue is demo. */
  copy?: University;
  settings?: Partial<Settings>;
  stored?: Partial<StoredCatalogue>;
  store?: FakeStore;
  /** The backend of the catalogue. The university is never refreshed in these tests. */
  fetchFunction?: FetchFunction;
};

/**
 * Wraps a component in the settings, the chosen university and its catalogue, as the root layout
 * does. Nothing is stored at start, unless `stored` says otherwise.
 */
export function withCatalogue(
  element: ReactElement,
  {
    copy = sampleUniversity,
    settings = {},
    stored = {},
    store = fakeStore(),
    fetchFunction = neverAnswering(),
  }: Options = {},
): ReactElement {
  return withUniversity(
    <CatalogueProvider
      initial={{ favourites: [], favouriteChannels: [], view: "list", bar: null, ...stored }}
      store={store}
      fetchFunction={fetchFunction}
    >
      {element}
    </CatalogueProvider>,
    { copy, settings, store },
  );
}
