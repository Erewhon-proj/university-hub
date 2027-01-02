import { act, fireEvent, waitFor, within } from "@testing-library/react-native";
import { router } from "expo-router";
import { renderRouter, screen } from "expo-router/testing-library";
import { Pressable } from "react-native";

import TabsLayout from "../../../app/(tabs)/_layout";
import * as bookletLayout from "../../../app/(tabs)/booklet/_layout";
import { CATALOGUE_KEY, SUBJECTS_KEY } from "../../lib/storage/subjectStorage";
import type { Settings } from "../../settings/settings";
import { shortDate, type CatalogueCopy } from "../../subjects/catalogue";
import type { SubjectLists } from "../../subjects/chosenSubjects";
import type { ExamResult } from "../../subjects/results";
import { answering, failingNetwork, replaceGlobalFetch } from "../../testing/fakeBackend";
import { fakeStore, type FakeStore } from "../../testing/fakeStore";
import { gravity, mechanics, sampleCatalogue } from "../../testing/sampleSubjects";
import { artsDepartment } from "../../testing/sampleUniversity";
import { SAMPLE_KEY, withSubjects } from "../../testing/withSubjects";
import { useUniversity } from "../../university/UniversityContext";
import { BookletScreen } from "../booklet/BookletScreen";
import { ManualSubjectScreen } from "./ManualSubjectScreen";
import { SubjectsScreen } from "./SubjectsScreen";

const Nothing = () => null;

/** In place of Home, a button that moves the student to a department without courses. */
function CourseChanger() {
  const { changeCourse } = useUniversity();
  return (
    <Pressable
      role="button"
      aria-label="change course"
      onPress={() => changeCourse(artsDepartment.id, null)}
    />
  );
}

const pages = {
  "(tabs)/index": CourseChanger,
  "(tabs)/services": Nothing,
  "(tabs)/news": Nothing,
  "(tabs)/maps": Nothing,
  "(tabs)/profile": Nothing,
  "(tabs)/info": Nothing,
  "(tabs)/booklet/_layout": bookletLayout,
  "(tabs)/booklet/index": BookletScreen,
  "(tabs)/booklet/add": SubjectsScreen,
  "(tabs)/booklet/add-by-hand": ManualSubjectScreen,
};

/** The date that the page writes for the sample catalogue, in the time zone of the device. */
const sampleDate = shortDate(sampleCatalogue.collectedAt);

const ADD_FIRST_YEAR = "Aggiungi tutte le materie del 1° anno";
const ADD_SECOND_YEAR = "Aggiungi tutte le materie del 2° anno";

type Options = { lists?: SubjectLists; settings?: Partial<Settings>; store?: FakeStore };

/** Opens the page from the booklet, as the student does. */
async function openFromBooklet(options: Options = {}) {
  await openAt("/booklet", options);
  await press("Aggiungi materie");
}

async function openAt(initialUrl: string, options: Options = {}) {
  const Layout = () => withSubjects(<TabsLayout />, options);
  await renderRouter({ "(tabs)/_layout": Layout, ...pages }, { initialUrl });
}

async function press(name: string) {
  await fireEvent.press(await screen.findByRole("button", { name }));
}

async function openTab(name: string) {
  await fireEvent.press(await screen.findByRole("tab", { name }));
}

async function write(label: string, text: string) {
  await fireEvent.changeText(await screen.findByLabelText(label), text);
}

function storedSubjects(store: FakeStore): unknown {
  return JSON.parse(store.saved.get(SUBJECTS_KEY) ?? "null");
}

describe("the pages that add subjects", () => {
  // The time limit of a request that never ends must not outlive its test.
  beforeEach(() => {
    jest.useFakeTimers();
    replaceGlobalFetch(answering(sampleCatalogue));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it("marks a chosen subject under each of its years and adds it to the booklet", async () => {
    // arrange
    await openFromBooklet();
    const telescopes = await screen.findAllByRole("checkbox", { name: "Telescopi, 6 CFU" });

    // act
    await fireEvent.press(telescopes[0]);
    const marked = screen.getAllByRole("checkbox", { checked: true });
    await press("Indietro");

    // assert
    expect(telescopes).toHaveLength(2);
    expect(marked).toHaveLength(2);
    expect(screen).toHavePathname("/booklet");
    expect(screen.getByRole("button", { name: "Rimuovi Telescopi" })).toBeTruthy();
  });

  it.each([
    { button: "Annulla", kept: true },
    { button: "Rimuovi", kept: false },
  ])("asks before removing a chosen subject, and $button decides", async ({ button, kept }) => {
    // arrange
    await openFromBooklet();
    const option = { name: "Meccanica celeste, 9 CFU" };
    await fireEvent.press(await screen.findByRole("checkbox", option));

    // act
    await fireEvent.press(screen.getByRole("checkbox", option));
    const asked = screen.queryByText("Rimuovere Meccanica celeste?");
    await press(button);

    // assert
    expect(asked).not.toBeNull();
    expect(screen.queryByText("Rimuovere Meccanica celeste?")).toBeNull();
    expect(screen.queryAllByRole("checkbox", { ...option, checked: true })).toHaveLength(
      kept ? 1 : 0,
    );
  });

  it.each<{ name: string; result: ExamResult | null; warnings: number }>([
    { name: "warns that a recorded result will be lost", result: 27, warnings: 1 },
    { name: "gives no warning without a result", result: null, warnings: 0 },
  ])("$name when it asks before a removal", async ({ result, warnings }) => {
    // arrange
    const chosen = { ...mechanics, id: mechanics.code, origin: null, result };
    await openFromBooklet({ lists: { [SAMPLE_KEY]: [chosen] } });

    // act
    await fireEvent.press(
      await screen.findByRole("checkbox", { name: "Meccanica celeste, 9 CFU" }),
    );

    // assert
    expect(screen.queryAllByText("Perderai anche il risultato dell'esame.")).toHaveLength(warnings);
  });

  it("shows only the subjects with the searched text, and all of them when it opens again", async () => {
    // arrange
    await openFromBooklet();

    // act
    await write("Cerca una materia", "gravita");
    const found = screen.getAllByRole("checkbox").map((option) => option.props.accessibilityLabel);
    await press("Indietro");
    await press("Aggiungi materie");

    // assert
    expect(found).toEqual(["Gravità e orbite, 6 CFU"]);
    expect(await screen.findAllByRole("checkbox")).toHaveLength(4);
  });

  it("adds the missing subjects of a year and keeps the grade of one already there", async () => {
    // arrange
    const store = fakeStore();
    const graded = { ...gravity, id: gravity.code, origin: null, result: 28 };
    await openFromBooklet({ lists: { [SAMPLE_KEY]: [graded] }, store });

    // act
    await press(ADD_SECOND_YEAR);

    // assert
    expect(screen.queryByRole("button", { name: ADD_SECOND_YEAR })).toBeNull();
    expect(screen.getByRole("button", { name: ADD_FIRST_YEAR })).toBeTruthy();
    expect(storedSubjects(store)).toMatchObject({
      [SAMPLE_KEY]: [
        { name: "Gravità e orbite", result: 28 },
        { name: "Telescopi", result: null },
      ],
    });
  });

  it("offers no whole year while a text is searched", async () => {
    // arrange
    await openFromBooklet();
    const before = await screen.findAllByText("Aggiungi tutte");

    // act
    await write("Cerca una materia", "meccanica");
    const during = screen.queryAllByText("Aggiungi tutte");
    await write("Cerca una materia", " ");

    // assert
    expect(before).toHaveLength(3);
    expect(during).toHaveLength(0);
    expect(screen.getAllByText("Aggiungi tutte")).toHaveLength(3);
  });

  it("offers a year above 60 credits one subject at a time", async () => {
    // arrange
    const store = fakeStore();
    const big = { ...mechanics, credits: 61 };
    replaceGlobalFetch(answering({ ...sampleCatalogue, subjects: [big, gravity] }));
    await openFromBooklet({ store });
    const option = await screen.findByRole("checkbox", { name: "Meccanica celeste, 61 CFU" });
    // Once the year is complete the button is absent in any case, so it is looked for before.
    const wholeYear = screen.queryByRole("button", { name: ADD_FIRST_YEAR });

    // act
    await fireEvent.press(option);

    // assert
    expect(wholeYear).toBeNull();
    expect(screen.getByRole("button", { name: ADD_SECOND_YEAR })).toBeTruthy();
    expect(storedSubjects(store)).toMatchObject({ [SAMPLE_KEY]: [{ credits: 61 }] });
  });

  it.each([
    { language: "it" as const, labels: ["Nome", "CFU"], ready: "Inglese" },
    { language: "it" as const, labels: ["Nome", "CFU"], ready: "Tirocinio" },
    { language: "it" as const, labels: ["Nome", "CFU"], ready: "Prova finale" },
    { language: "en" as const, labels: ["Name", "CFU"], ready: "English" },
    { language: "en" as const, labels: ["Name", "CFU"], ready: "Internship" },
    { language: "en" as const, labels: ["Name", "CFU"], ready: "Final exam" },
  ])("writes $ready in the form and keeps the credits", async ({ language, labels, ready }) => {
    // arrange
    await openAt("/booklet/add-by-hand", { settings: { language } });
    const [name, credits] = labels;
    await write(credits, "6");

    // act
    await press(ready);

    // assert
    expect(screen.getByLabelText(name).props.value).toBe(ready);
    expect(screen.getByLabelText(credits).props.value).toBe("6");
  });

  it("takes away the error of the name, and the saved subject can be passed", async () => {
    // arrange
    const store = fakeStore();
    await openAt("/booklet/add-by-hand", { store });
    await write("CFU", "3");
    await press("Salva");
    const error = screen.queryByRole("alert");

    // act
    await press("Inglese");
    const errorAfter = screen.queryByRole("alert");
    await press("Salva");
    await press("Inglese, 3 CFU, voto: nessuno");
    await fireEvent.press(screen.getByRole("radio", { name: "Idoneo" }));

    // assert
    expect(error).not.toBeNull();
    expect(errorAfter).toBeNull();
    expect(storedSubjects(store)).toMatchObject({
      [SAMPLE_KEY]: [{ name: "Inglese", credits: 3, result: "passed" }],
    });
  });

  it("starts the form from a text that was not found, and stores what is written", async () => {
    // arrange
    const store = fakeStore();
    await openFromBooklet({ store });
    await write("Cerca una materia", " Storia della scienza ");
    const message = screen.queryByText("Nessuna materia trovata.");
    await press("Aggiungi a mano");

    // act
    await write("CFU", "6");
    await fireEvent.press(screen.getByRole("radio", { name: "3" }));
    await fireEvent.press(screen.getByRole("radio", { name: "Secondo" }));
    await press("Salva");

    // assert
    expect(message).not.toBeNull();
    expect(screen).toHavePathname("/booklet");
    expect(screen.getByText("Storia della scienza")).toBeTruthy();
    expect(storedSubjects(store)).toEqual({
      [SAMPLE_KEY]: [
        {
          id: "manual-1",
          code: null,
          name: "Storia della scienza",
          credits: 6,
          years: [3],
          semester: "second",
          origin: null,
          result: null,
        },
      ],
    });
  });

  it("stores no year and no semester when they are taken back", async () => {
    // arrange
    const store = fakeStore();
    await openFromBooklet({ store });
    await press("Aggiungi a mano");
    await write("Nome", "Ottica");
    await write("CFU", "9");

    // act
    for (const [group, option] of [
      ["Anno (facoltativo)", "1"],
      ["Semestre (facoltativo)", "Annuale"],
    ]) {
      const choice = within(screen.getByLabelText(group));
      await fireEvent.press(choice.getByRole("radio", { name: option }));
      await fireEvent.press(choice.getByRole("radio", { name: "Non indicato" }));
    }
    await press("Salva");

    // assert
    expect(storedSubjects(store)).toMatchObject({
      [SAMPLE_KEY]: [{ name: "Ottica", years: [], semester: null }],
    });
  });

  it("explains each wrong field and saves nothing", async () => {
    // arrange
    const store = fakeStore();
    await openFromBooklet({ store });
    await press("Aggiungi a mano");
    await write("CFU", "31");

    // act
    await press("Salva");
    const errors = screen.getAllByRole("alert").map((alert) => alert.props.children);
    await write("CFU", "30");

    // assert
    expect(errors).toEqual(["Scrivi il nome della materia.", "Scrivi un numero intero da 1 a 30."]);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(storedSubjects(store)).toBeNull();
  });

  // The button of the page and the one of the phone, or of the browser.
  it.each([
    ["its button", () => press("Indietro")],
    ["the device", () => act(async () => router.back())],
  ])("goes back one page at a time with %s", async (_case, back) => {
    // arrange
    await openFromBooklet();
    await write("Cerca una materia", "gravita");
    await press("Aggiungi a mano");

    // act
    await back();
    await waitFor(() => expect(screen).toHavePathname("/booklet/add"));
    const stillFound = screen.queryAllByRole("checkbox");
    await back();

    // assert
    expect(stillFound).toHaveLength(1);
    expect(screen).toHavePathname("/booklet");
  });

  it("shows the booklet from its tab, and goes back to Home from there", async () => {
    // arrange
    await openAt("/");
    await openTab("Libretto");
    await press("Aggiungi materie");

    // act
    await openTab("Libretto");
    await waitFor(() => expect(screen).toHavePathname("/booklet"));
    await act(async () => router.back());

    // assert
    expect(screen).toHavePathname("/");
  });

  it("forgets the search and the form when the course changes", async () => {
    // arrange
    await openFromBooklet();
    await write("Cerca una materia", "zzz");
    await press("Aggiungi a mano");
    await openTab("Home");

    // act
    await press("change course");
    await openTab("Libretto");

    // assert
    expect(screen).toHavePathname("/booklet");
    await press("Aggiungi materie");
    expect((await screen.findByLabelText("Nome")).props.value).toBe("");
    await press("Indietro");
    expect(screen).toHavePathname("/booklet");
  });

  it.each(["/booklet/add", "/booklet/add-by-hand"])(
    "goes back to the booklet from %s opened at its address",
    async (address) => {
      // arrange
      await openAt(address);

      // act
      await press("Indietro");

      // assert
      expect(screen).toHavePathname("/booklet");
    },
  );

  it("opens the form at once in a department without courses", async () => {
    // arrange
    const settings = { departmentId: "arts", degreeCourseId: null };

    // act
    await openFromBooklet({ settings });

    // assert
    expect(await screen.findByLabelText("Nome")).toBeTruthy();
    expect(screen.queryByLabelText("Cerca una materia")).toBeNull();
    expect(screen.getByRole("button", { name: "Tirocinio" })).toBeTruthy();
  });

  it("shows the saved catalogue with its date when the backend fails", async () => {
    // arrange
    replaceGlobalFetch(failingNetwork());
    const copy: CatalogueCopy = { key: SAMPLE_KEY, catalogue: sampleCatalogue };
    const store = fakeStore({ [CATALOGUE_KEY]: JSON.stringify(copy) });

    // act
    await openFromBooklet({ store });

    // assert
    const line = `Elenco non aggiornato. Vedi quello del ${sampleDate}.`;
    expect(await screen.findByText(line)).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Riprova" })).toBeTruthy();
  });

  it("offers to retry and to add by hand when the backend fails without a copy", async () => {
    // arrange
    replaceGlobalFetch(failingNetwork());
    await openFromBooklet();
    const error = await screen.findByRole("alert");
    const addByHand = screen.queryByRole("button", { name: "Aggiungi a mano" });
    replaceGlobalFetch(answering(sampleCatalogue));

    // act
    await press("Riprova");

    // assert
    expect(error).toBeTruthy();
    expect(addByHand).not.toBeNull();
    expect(await screen.findAllByRole("checkbox")).toHaveLength(4);
  });
});
