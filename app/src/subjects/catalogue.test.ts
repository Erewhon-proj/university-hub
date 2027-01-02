import { gravity, mechanics, sampleCatalogue, telescopes } from "../testing/sampleSubjects";
import {
  INITIAL_CATALOGUE,
  nextCatalogue,
  parseCatalogueCopy,
  searchSubjects,
  shortDate,
  subjectsByYear,
  type CatalogueEvent,
  type CatalogueState,
} from "./catalogue";

const newerCatalogue = { ...sampleCatalogue, collectedAt: "2026-12-31T08:00:00Z" };

describe("searchSubjects", () => {
  it.each([
    { name: "everything for an empty text", text: "", expected: sampleCatalogue.subjects },
    { name: "everything for spaces", text: "  ", expected: sampleCatalogue.subjects },
    { name: "a part of the name", text: "celeste", expected: [mechanics] },
    { name: "capital letters", text: "TELE", expected: [telescopes] },
    { name: "a text without the accent", text: "gravita", expected: [gravity] },
    { name: "a text with a wrong accent", text: "gravitá ", expected: [gravity] },
    { name: "nothing when no name matches", text: "chimica", expected: [] },
  ])("finds $name", ({ text, expected }) => {
    // act
    const found = searchSubjects(sampleCatalogue.subjects, text);

    // assert
    expect(found).toEqual(expected);
  });
});

describe("subjectsByYear", () => {
  it("orders the years and repeats an optional subject under each of its own", () => {
    // arrange
    const subjects = [gravity, mechanics, telescopes];

    // act
    const years = subjectsByYear(subjects);

    // assert
    expect(years).toEqual([
      { year: 1, subjects: [mechanics] },
      { year: 2, subjects: [gravity, telescopes] },
      { year: 3, subjects: [telescopes] },
    ]);
  });
});

describe("parseCatalogueCopy", () => {
  const copy = { key: "example/science/l-01", catalogue: sampleCatalogue };

  it("reads back what was stored", () => {
    // arrange
    const stored: unknown = JSON.parse(JSON.stringify(copy));

    // act
    const read = parseCatalogueCopy(stored);

    // assert
    expect(read).toEqual(copy);
  });

  it.each([
    { name: "nothing", stored: null },
    { name: "no key", stored: { catalogue: sampleCatalogue } },
    { name: "no catalogue", stored: { key: copy.key } },
    { name: "no year", catalogue: { ...sampleCatalogue, academicYear: 2026 } },
    { name: "no date", catalogue: { ...sampleCatalogue, collectedAt: null } },
    { name: "a subject without a code", catalogue: withSubject({ ...mechanics, code: null }) },
    {
      name: "a subject without a semester",
      catalogue: withSubject({ ...mechanics, semester: null }),
    },
    { name: "a subject without credits", catalogue: withSubject({ ...mechanics, credits: null }) },
  ])("gives nothing with $name", ({ stored, catalogue }) => {
    // act
    const read = parseCatalogueCopy(stored ?? { key: copy.key, catalogue });

    // assert
    expect(read).toBeNull();
  });
});

function withSubject(subject: unknown): unknown {
  return { ...sampleCatalogue, subjects: [gravity, subject] };
}

describe("nextCatalogue", () => {
  const withCopy: CatalogueState = { catalogue: sampleCatalogue, status: "loading" };
  const current: CatalogueState = { catalogue: newerCatalogue, status: "current" };
  const copyRead: CatalogueEvent = { type: "copyRead", catalogue: sampleCatalogue };

  it.each<{ name: string; state: CatalogueState; event: CatalogueEvent; expected: CatalogueState }>(
    [
      { name: "shows the copy", state: INITIAL_CATALOGUE, event: copyRead, expected: withCopy },
      {
        name: "shows a copy read after the failure",
        state: { catalogue: null, status: "failed" },
        event: copyRead,
        expected: { catalogue: sampleCatalogue, status: "failed" },
      },
      {
        name: "ignores a copy read after the answer",
        state: current,
        event: copyRead,
        expected: current,
      },
      {
        name: "replaces the copy with the answer",
        state: withCopy,
        event: { type: "answered", catalogue: newerCatalogue },
        expected: current,
      },
      {
        name: "keeps the copy after a failure",
        state: withCopy,
        event: { type: "failed" },
        expected: { catalogue: sampleCatalogue, status: "failed" },
      },
      {
        name: "keeps the copy of a course that is no longer served",
        state: withCopy,
        event: { type: "notServed" },
        expected: { catalogue: sampleCatalogue, status: "notServed" },
      },
      {
        name: "keeps the copy while it tries again",
        state: { catalogue: sampleCatalogue, status: "failed" },
        event: { type: "retried" },
        expected: withCopy,
      },
      {
        name: "forgets the catalogue of before when the page opens",
        state: { catalogue: sampleCatalogue, status: "current" },
        event: { type: "opened" },
        expected: INITIAL_CATALOGUE,
      },
    ],
  )("$name", ({ state, event, expected }) => {
    // act
    const next = nextCatalogue(state, event);

    // assert
    expect(next).toEqual(expected);
  });
});

describe("shortDate", () => {
  it("writes day and month with two figures", () => {
    // arrange
    // Noon on the clock of the device, so the test gives the same day in every time zone.
    const isoDate = new Date(2027, 0, 5, 12).toISOString();

    // act
    const written = shortDate(isoDate);

    // assert
    expect(written).toBe("05/01/2027");
  });
});
