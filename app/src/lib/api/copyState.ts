/**
 * What a page shows while the backend is asked for data that has a copy on the device: the copy
 * first, then the answer that replaces it.
 */
export type CopyState<T> = {
  /** The answer of the backend, or the copy until it comes. */
  data: T | null;
  /**
   * `loading` while the backend is asked, `failed` when it did not answer, `notServed` when it
   * answered that it does not have the data.
   */
  status: "loading" | "current" | "failed" | "notServed";
};

export type CopyEvent<T> =
  /** The page opened, or what it shows changed: nothing of before is kept. */
  | { type: "opened" }
  /** The backend is asked again: what is shown stays. */
  | { type: "retried" }
  | { type: "copyRead"; data: T }
  | { type: "answered"; data: T }
  | { type: "failed" }
  | { type: "notServed" };

/** Nothing is known yet and the backend is being asked. */
export const NOTHING_YET: CopyState<never> = { data: null, status: "loading" };

export function nextCopyState<T>(state: CopyState<T>, event: CopyEvent<T>): CopyState<T> {
  switch (event.type) {
    case "opened":
      return NOTHING_YET;
    case "retried":
      return { ...state, status: "loading" };
    case "copyRead":
      // The backend can answer before the device has read its copy, which is then older.
      return state.status === "current" ? state : { ...state, data: event.data };
    case "answered":
      return { data: event.data, status: "current" };
    case "failed":
    case "notServed":
      return { ...state, status: event.type };
  }
}
