import { fireEvent, render, screen, within } from "@testing-library/react-native";

import { SUBJECTS_KEY } from "../../lib/storage/subjectStorage";
import type { University } from "../../lib/api/universities";
import type { Settings } from "../../settings/settings";
import type { SubjectLists } from "../../subjects/chosenSubjects";
import type { ExamResult } from "../../subjects/results";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { gravity, mechanics } from "../../testing/sampleSubjects";
import {
  artsDepartment,
  sampleCourse,
  sampleOrigin,
  sampleUniversity,
  scienceDepartment,
} from "../../testing/sampleUniversity";
import { withSafeArea } from "../../testing/withSafeArea";
import { SAMPLE_KEY, withSubjects } from "../../testing/withSubjects";
import { BookletScreen } from "./BookletScreen";

/** Mechanics, 9 credits, and gravity, 6 credits, each with its result. */
function booklet(ofMechanics: ExamResult | null, ofGravity: ExamResult | null): SubjectLists {
  return {
    [SAMPLE_KEY]: [
      { ...mechanics, id: mechanics.code, origin: null, result: ofMechanics },
      { ...gravity, id: gravity.code, origin: null, result: ofGravity },
    ],
  };
}

/** One passed exam with these credits, in the list with this key. */
function passedCredits(credits: number, key = SAMPLE_KEY): SubjectLists {
  return {
    [key]: [{ ...mechanics, credits, id: mechanics.code, origin: null, result: "passed" }],
  };
}

/** The sample university, with a master in place of the bachelor. */
const universityWithMaster: University = {
  ...sampleUniversity,
  departments: [
    { ...scienceDepartment, degreeCourses: [{ ...sampleCourse, level: "master" }] },
    artsDepartment,
  ],
};

type Options = { settings?: Partial<Settings>; store?: FakeStore; university?: University };

async function renderBooklet(lists?: SubjectLists, options: Options = {}) {
  await render(withSafeArea(withSubjects(<BookletScreen />, { lists, ...options })));
}

async function press(role: "button" | "radio", name: string) {
  await fireEvent.press(screen.getByRole(role, { name }));
}

/** The number shown under a label of the summary. */
function numberUnder(label: string) {
  return within(screen.getByLabelText(label));
}

describe("BookletScreen", () => {
  // The time limit of the request for the university must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("says that there are no subjects and offers to add them", async () => {
    // act
    await renderBooklet();

    // assert
    expect(screen.getByText("Non hai ancora aggiunto materie.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Aggiungi materie" })).toBeTruthy();
    expect(screen.queryByText("Media ponderata")).toBeNull();
    expect(screen.queryByRole("button", { name: "Prossimi appelli" })).toBeNull();
  });

  it.each([
    {
      name: "in Italian",
      language: "it" as const,
      lists: booklet(30, 24),
      expected: {
        "Media ponderata": "27,60",
        "Base di laurea": "101,2",
        "CFU superati": "15 di 180",
      },
    },
    {
      name: "in English",
      language: "en" as const,
      lists: booklet(30, 24),
      expected: {
        "Weighted average": "27.60",
        "Graduation base": "101.2",
        "CFU passed": "15 of 180",
      },
    },
    {
      name: "without grades",
      language: "it" as const,
      lists: booklet("passed", null),
      expected: { "Media ponderata": "–", "Base di laurea": "–", "CFU superati": "9 di 180" },
    },
  ])("shows the numbers of the course $name", async ({ language, lists, expected }) => {
    // act
    await renderBooklet(lists, { settings: { language } });

    // assert
    for (const [label, value] of Object.entries(expected)) {
      expect(numberUnder(label).getByText(value)).toBeTruthy();
    }
  });

  it.each([
    { language: "it" as const, credits: 120, total: "120 di 180", missing: "Ne mancano 60" },
    { language: "it" as const, credits: 179, total: "179 di 180", missing: "Ne manca 1" },
    { language: "en" as const, credits: 120, total: "120 of 180", missing: "60 missing" },
    { language: "en" as const, credits: 179, total: "179 of 180", missing: "1 missing" },
  ])("says in $language what is missing after $credits credits", async (expected) => {
    // arrange
    const { language, credits, total, missing } = expected;

    // act
    await renderBooklet(passedCredits(credits), { settings: { language } });

    // assert
    const box = numberUnder(language === "it" ? "CFU superati" : "CFU passed");
    expect(box.getByLabelText(total)).toBeTruthy();
    expect(box.getByText(missing)).toBeTruthy();
  });

  it.each([180, 186])("says that nothing is missing after %i credits", async (credits) => {
    // act
    await renderBooklet(passedCredits(credits));

    // assert
    expect(numberUnder("CFU superati").getByText(`${credits} di 180`)).toBeTruthy();
    expect(screen.queryByText(/Ne manca/)).toBeNull();
  });

  it("compares the credits of a master with its own total", async () => {
    // act
    await renderBooklet(passedCredits(54), { university: universityWithMaster });

    // assert
    expect(numberUnder("CFU superati").getByText("54 di 120")).toBeTruthy();
    expect(screen.getByText("Ne mancano 66")).toBeTruthy();
  });

  it("shows only the passed credits in a department without courses", async () => {
    // arrange
    const settings = { departmentId: artsDepartment.id, degreeCourseId: null };

    // act
    await renderBooklet(passedCredits(9, "example/arts/"), { settings });

    // assert
    expect(numberUnder("CFU superati").getByText("9")).toBeTruthy();
    expect(screen.queryByText(/Ne manca/)).toBeNull();
  });

  it.each([
    {
      name: "without subjects",
      lists: undefined,
      expected: ["Libretto", "Aggiungi materie", "Non hai ancora aggiunto materie."],
    },
    {
      name: "with subjects",
      lists: booklet(30, null),
      expected: ["Libretto", "Aggiungi materie", "Media ponderata"],
    },
  ])("has the button that adds subjects under the title, $name", async ({ lists, expected }) => {
    // act
    await renderBooklet(lists);

    // assert
    const inOrder = screen.getAllByText(
      /^(Libretto|Aggiungi materie|Media ponderata|Non hai ancora aggiunto materie\.)$/,
    );
    expect(inOrder.map((text) => text.props.children)).toEqual(expected);
  });

  it.each<{
    name: string;
    before: ExamResult | null;
    radio: string;
    shown: string;
    stored: ExamResult;
    average: string;
  }>([
    { name: "a grade", before: null, radio: "24", shown: "24", stored: 24, average: "27,60" },
    {
      name: "honours in place of a grade",
      before: 24,
      radio: "30 e lode",
      shown: "30L",
      stored: "honours",
      average: "30,00",
    },
    {
      name: "an exam without a grade",
      before: 24,
      radio: "Idoneo",
      shown: "Idoneo",
      stored: "passed",
      average: "30,00",
    },
  ])("records $name and updates the average", async ({ before, radio, shown, stored, average }) => {
    // arrange
    const store = fakeStore();
    await renderBooklet(booklet(30, before), { store });

    // act
    await fireEvent.press(screen.getByRole("button", { name: /^Gravità e orbite, 6 CFU/ }));
    await press("radio", radio);

    // assert
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(
      screen.getByRole("button", { name: `Gravità e orbite, 6 CFU, voto: ${radio}` }),
    ).toBeTruthy();
    expect(screen.getByText(shown)).toBeTruthy();
    expect(numberUnder("Media ponderata").getByText(average)).toBeTruthy();
    expect(JSON.parse(store.saved.get(SUBJECTS_KEY) ?? "null")).toEqual(booklet(30, stored));
  });

  it.each([
    { language: "it" as const, credits: "9 CFU · Astronomia, triennale", grade: "voto: nessuno" },
    { language: "en" as const, credits: "9 CFU · Astronomy, bachelor", grade: "grade: none" },
  ])("says in $language which other course a subject comes from", async (expected) => {
    // arrange
    const { language, credits, grade } = expected;
    const elective = { ...mechanics, id: mechanics.code, origin: sampleOrigin, result: null };

    // act
    await renderBooklet({ [SAMPLE_KEY]: [elective] }, { settings: { language } });

    // assert
    expect(screen.getByText(credits)).toBeTruthy();
    expect(
      screen.getByRole("button", { name: `Meccanica celeste, ${credits}, ${grade}` }),
    ).toBeTruthy();
  });

  it("marks the recorded result and takes it away", async () => {
    // arrange
    await renderBooklet(booklet(30, 24));
    await press("button", "Gravità e orbite, 6 CFU, voto: 24");
    const marked = screen.getAllByRole("radio", { checked: true });

    // act
    await press("button", "Togli voto");

    // assert
    expect(marked.map((radio) => radio.props.accessibilityLabel)).toEqual(["24"]);
    expect(
      screen.getByRole("button", { name: "Gravità e orbite, 6 CFU, voto: nessuno" }),
    ).toBeTruthy();
    expect(numberUnder("Media ponderata").getByText("30,00")).toBeTruthy();
  });

  it("changes nothing when the results are closed", async () => {
    // arrange
    const store = fakeStore();
    await renderBooklet(booklet(30, null), { store });
    await press("button", "Gravità e orbite, 6 CFU, voto: nessuno");
    const removable = screen.queryByRole("button", { name: "Togli voto" });

    // act
    await press("button", "Chiudi");

    // assert
    expect(removable).toBeNull();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(store.saved.has(SUBJECTS_KEY)).toBe(false);
  });

  it("removes only the pressed subject, after the student confirms", async () => {
    // arrange
    await renderBooklet(booklet(null, null));
    const creditsBefore = screen.getAllByText(/ CFU$/).map((credits) => credits.props.children);
    await press("button", "Rimuovi Meccanica celeste");
    const stillThere = screen.queryByText("Meccanica celeste");

    // act
    await press("button", "Rimuovi");

    // assert
    expect(creditsBefore).toEqual(["9 CFU", "6 CFU"]);
    expect(stillThere).not.toBeNull();
    expect(screen.queryByText("Meccanica celeste")).toBeNull();
    expect(screen.getByText("Gravità e orbite")).toBeTruthy();
  });

  it.each([
    { name: "says that the result is lost", result: 27, warnings: 1 },
    { name: "says nothing of a result that is not there", result: null, warnings: 0 },
  ])("$name and keeps the subject when cancelled", async ({ result, warnings }) => {
    // arrange
    const store = fakeStore();
    await renderBooklet(booklet(result, null), { store });
    await press("button", "Rimuovi Meccanica celeste");
    const shown = screen.queryAllByText("Perderai anche il risultato dell'esame.");

    // act
    await press("button", "Annulla");

    // assert
    expect(shown).toHaveLength(warnings);
    expect(screen.queryByText("Rimuovere Meccanica celeste?")).toBeNull();
    expect(screen.getByText("Meccanica celeste")).toBeTruthy();
    expect(store.saved.has(SUBJECTS_KEY)).toBe(false);
  });
});
