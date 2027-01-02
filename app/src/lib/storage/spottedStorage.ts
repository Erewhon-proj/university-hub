import type { SeenMarks } from "../../features/spotted/spotted";
import type { KeyValueStore } from "./keyValueStore";
import { loadStoredJson, saveStoredJson } from "./storedJson";

/**
 * For each Spotted channel, the newest post seen, so the page can mark the posts that came after.
 * Only numbers are kept: never a post, and nothing that reaches the backend.
 */
export const SPOTTED_SEEN_KEY = "hub.spottedSeen";

/** Reads stored marks: an object of channel usernames and post numbers. Anything else is `null`. */
export function parseSeenMarks(raw: unknown): SeenMarks | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }
  const entries = Object.entries(raw);
  const valid = entries.every(
    ([, number]) => typeof number === "number" && Number.isInteger(number) && number >= 0,
  );
  return valid ? (Object.fromEntries(entries) as SeenMarks) : null;
}

/** Reads the marks. Nothing stored, or nothing readable, gives `null`, as at the first visit. */
export function loadSeenMarks(store: KeyValueStore): Promise<SeenMarks | null> {
  return loadStoredJson<SeenMarks | null>(store, SPOTTED_SEEN_KEY, parseSeenMarks, null);
}

/** Writes the marks. */
export function saveSeenMarks(store: KeyValueStore, marks: SeenMarks): Promise<void> {
  return saveStoredJson(store, SPOTTED_SEEN_KEY, marks);
}
