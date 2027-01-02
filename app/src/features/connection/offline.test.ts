import type { DataResult } from "../../lib/api/dataSource";
import type { Connection } from "../../university/connection";
import { isOffline, savedSince } from "./offline";

const OLDER = "2026-12-28T08:00:00.000Z";
const NEWER = "2026-12-29T08:00:00.000Z";

type Loaded = DataResult<unknown> | "loading";

const saved = (savedAt: string): Loaded => ({ source: "saved", data: [], savedAt });
const answered: Loaded = { source: "backend", data: [] };

describe("savedSince", () => {
  it.each<[string, Loaded[], string | null]>([
    [
      "the oldest time of the saved copies",
      [saved(NEWER), answered, saved(OLDER), saved(NEWER)],
      OLDER,
    ],
    ["nothing when no list is a saved copy", [answered, "loading", { source: "error" }], null],
    ["nothing for no lists", [], null],
    [
      "nothing for a copy shown while the backend is still asked",
      [{ source: "saved", data: [], savedAt: OLDER, checking: true }, answered],
      null,
    ],
  ])("gives %s", (_case, results, expected) => {
    // act
    const since = savedSince(results);

    // assert
    expect(since).toBe(expected);
  });
});

describe("isOffline", () => {
  it.each<[string, Connection, Loaded[], boolean]>([
    ["when the university cannot be reached", "unreachable", [answered], true],
    ["when a list is a saved copy", "reached", [saved(OLDER)], true],
    ["not when everything answers", "reached", [answered, answered], false],
    ["not while the university is still asked", "unknown", ["loading"], false],
  ])("counts the backend as unreachable %s", (_case, connection, results, expected) => {
    // act
    const offline = isOffline(connection, results);

    // assert
    expect(offline).toBe(expected);
  });
});
