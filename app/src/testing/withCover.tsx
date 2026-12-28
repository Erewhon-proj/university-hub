import type { ReactElement } from "react";

import { DEFAULT_COVER, type CoverState } from "../cover/cover";
import { CoverProvider } from "../cover/CoverContext";
import { fakeStore, type FakeStore } from "./fakeStore";

/**
 * Wraps a component in the cover of the app, kept in a fake store, as the root layout does.
 * The cover starts from the default, changed by `cover`.
 */
export function withCover(
  element: ReactElement,
  cover: Partial<CoverState> = {},
  store: FakeStore = fakeStore(),
): ReactElement {
  return (
    <CoverProvider initial={{ ...DEFAULT_COVER, ...cover }} store={store}>
      {element}
    </CoverProvider>
  );
}
