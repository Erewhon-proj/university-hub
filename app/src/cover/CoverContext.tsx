import { createContext, use, useState, type ReactNode } from "react";

import { saveCover } from "../lib/storage/coverStorage";
import type { KeyValueStore } from "../lib/storage/keyValueStore";
import { DEFAULT_COVER, type CoverChoice, type CoverState } from "./cover";

type CoverContextValue = {
  cover: CoverState;
  /** Chooses a cover. The own image is kept, so it stays offered among the choices. */
  chooseCover: (choice: CoverChoice) => void;
  /** Stores a new own image and chooses it. */
  setOwnImage: (image: string) => void;
};

// Without a provider, as in the tests of single components, the app shows the default cover and
// changes are ignored.
const CoverContext = createContext<CoverContextValue>({
  cover: DEFAULT_COVER,
  chooseCover: () => {},
  setOwnImage: () => {},
});

type CoverProviderProps = {
  /** The cover read from the store at start. */
  initial: CoverState;
  store: KeyValueStore;
  children: ReactNode;
};

/** Shares the cover with every screen and stores each change. */
export function CoverProvider({ initial, store, children }: CoverProviderProps) {
  const [cover, setCover] = useState(initial);

  function update(next: CoverState) {
    setCover(next);
    // A failed save is not shown: the choice still applies until the app is closed.
    saveCover(store, next).catch(() => {});
  }

  return (
    <CoverContext
      value={{
        cover,
        chooseCover: (choice) => update({ ...cover, choice }),
        setOwnImage: (image) => update({ choice: "own", image }),
      }}
    >
      {children}
    </CoverContext>
  );
}

/** The cover of Home and the functions that change it. */
export function useCover(): CoverContextValue {
  return use(CoverContext);
}
