import { gravity, mechanics, sampleCatalogue, telescopes } from "../testing/sampleSubjects";
import {
  fitsWholeYear,
  parseCatalogueCopy,
  searchSubjects,
  shortDate,
  subjectsByYear,
} from "./catalogue";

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

describe("fitsWholeYear", () => {
  it.each([
    { credits: [], expected: true },
    { credits: [30, 30], expected: true },
    { credits: [30, 31], expected: false },
  ])("answers $expected for subjects of $credits credits", ({ credits, expected }) => {
    // arrange
    const subjects = credits.map((value) => ({ ...mechanics, credits: value }));

    // act
    const fits = fitsWholeYear(subjects);

    // assert
    expect(fits).toBe(expected);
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
