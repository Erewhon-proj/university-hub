/** Whether the app is showing saved data because a backend does not answer. */
import type { DataResult } from "../../lib/api/dataSource";
import type { Connection } from "../../university/connection";

/** A load as a screen holds it. */
type Loaded = DataResult<unknown> | "loading";

/**
 * When the oldest saved copy among `results` was saved, or `null` when none is a saved copy. A copy
 * shown while the backend is still asked does not count: the backend has not failed yet.
 */
export function savedSince(results: readonly Loaded[]): string | null {
  const times = results.flatMap((result) =>
    result !== "loading" && result.source === "saved" && result.checking !== true
      ? [result.savedAt]
      : [],
  );
  return times.length === 0
    ? null
    : times.reduce((oldest, time) => (time < oldest ? time : oldest));
}

/**
 * The backend counts as unreachable when the request for the university failed, or when a list of
 * the department is a saved copy: the catalogue can come from another backend than the index.
 */
export function isOffline(connection: Connection, results: readonly Loaded[]): boolean {
  return connection === "unreachable" || savedSince(results) !== null;
}
